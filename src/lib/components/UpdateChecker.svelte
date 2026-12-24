<script>
  import { onMount, onDestroy } from 'svelte';
  import { invoke } from '@tauri-apps/api/core';
  import { listen } from '@tauri-apps/api/event';
  import { Download, X, RefreshCw } from '@lucide/svelte';
  import { locale } from '../stores/locale';

  let updateAvailable = null;
  let downloading = false;
  let downloadProgress = 0;
  let showUpdateModal = false;
  let checkingUpdates = false;
  let unlistenProgress;

  onMount(async () => {
    // Слушаем прогресс загрузки
    unlistenProgress = await listen('download-progress', (event) => {
      downloadProgress = event.payload;
    });

    // Проверяем обновления при запуске
    await checkForUpdates();
  });

  onDestroy(() => {
    if (unlistenProgress) {
      unlistenProgress();
    }
  });

  async function checkForUpdates() {
    checkingUpdates = true;
    try {
      const update = await invoke('check_for_updates');
      if (update) {
        updateAvailable = update;
        showUpdateModal = true;
      }
    } catch (error) {
      console.error('Failed to check updates:', error);
    } finally {
      checkingUpdates = false;
    }
  }

  async function installUpdate() {
    if (!updateAvailable || !updateAvailable.download_url) {
      console.error('No download URL available');
      return;
    }

    downloading = true;
    downloadProgress = 0;

    try {
      // Скачиваем обновление
      const installerPath = await invoke('download_update', {
        url: updateAvailable.download_url
      });

      // Устанавливаем и перезапускаем приложение
      await invoke('install_update', {
        installerPath
      });
    } catch (error) {
      console.error('Failed to install update:', error);
      alert($locale === 'en' 
        ? 'Failed to download update. Please try again later.' 
        : $locale === 'ru' 
        ? 'Не удалось скачать обновление. Попробуйте позже.' 
        : 'Не вдалося завантажити оновлення. Спробуйте пізніше.');
      downloading = false;
    }
  }

  function dismissUpdate() {
    showUpdateModal = false;
  }
</script>

{#if showUpdateModal && updateAvailable}
  <div class="modal-overlay">
    <div class="modal">
      <div class="modal-header">
        <div class="modal-icon">
          <Download size={24} />
        </div>
        <h2 class="modal-title">
          {$locale === 'en' ? 'Update Available' : $locale === 'ru' ? 'Доступно обновление' : 'Доступне оновлення'}
        </h2>
        <button class="close-btn" on:click={dismissUpdate}>
          <X size={20} />
        </button>
      </div>

      <div class="modal-body">
        <p class="version-text">
          {$locale === 'en' ? 'Version' : $locale === 'ru' ? 'Версия' : 'Версія'}: 
          <strong>{updateAvailable.version}</strong>
        </p>

        {#if updateAvailable.notes}
          <div class="release-notes">
            <h3>{$locale === 'en' ? 'What\'s new:' : $locale === 'ru' ? 'Что нового:' : 'Що нового:'}</h3>
            <div class="notes-content">{updateAvailable.notes}</div>
          </div>
        {/if}

        {#if downloading}
          <div class="progress-container">
            <div class="progress-bar">
              <div class="progress-fill" style="width: {downloadProgress}%"></div>
            </div>
            <p class="progress-text">{downloadProgress}%</p>
          </div>
        {/if}
      </div>

      <div class="modal-footer">
        <button class="btn btn-secondary" on:click={dismissUpdate} disabled={downloading}>
          {$locale === 'en' ? 'Later' : $locale === 'ru' ? 'Позже' : 'Пізніше'}
        </button>
        <button class="btn btn-primary" on:click={installUpdate} disabled={downloading}>
          {#if downloading}
            <RefreshCw size={16} class="spin" />
          {:else}
            <Download size={16} />
          {/if}
          {$locale === 'en' ? 'Install Now' : $locale === 'ru' ? 'Установить сейчас' : 'Встановити зараз'}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: rgba(0, 0, 0, 0.7);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: var(--z-modal);
    animation: fadeIn 200ms var(--ease-out);
  }

  .modal {
    background: var(--bg-elevated);
    border-radius: var(--radius-lg);
    border: 1px solid var(--border-ui);
    box-shadow: var(--shadow-xl);
    width: 90%;
    max-width: 500px;
    overflow: hidden;
    animation: slideUp 300ms var(--ease-out);
  }

  .modal-header {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-5);
    border-bottom: 1px solid var(--border-subtle);
  }

  .modal-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: var(--radius-md);
    background: var(--accent-subtle);
    color: var(--accent-base);
  }

  .modal-title {
    flex: 1;
    font-size: 18px;
    font-weight: 600;
    color: var(--text-primary);
    margin: 0;
  }

  .close-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: var(--radius-md);
    border: none;
    background: transparent;
    color: var(--text-secondary);
    cursor: pointer;
    transition: all var(--transition-base);
  }

  .close-btn:hover {
    background: var(--bg-hover);
    color: var(--text-primary);
  }

  .modal-body {
    padding: var(--space-5);
  }

  .version-text {
    font-size: 14px;
    color: var(--text-secondary);
    margin: 0 0 var(--space-4) 0;
  }

  .version-text strong {
    color: var(--accent-base);
    font-weight: 600;
  }

  .release-notes {
    margin-bottom: var(--space-4);
  }

  .release-notes h3 {
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary);
    margin: 0 0 var(--space-2) 0;
  }

  .notes-content {
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.6;
    max-height: 150px;
    overflow-y: auto;
    padding: var(--space-3);
    background: var(--bg-base);
    border-radius: var(--radius-md);
  }

  .progress-container {
    margin-top: var(--space-4);
  }

  .progress-bar {
    width: 100%;
    height: 8px;
    background: var(--bg-base);
    border-radius: var(--radius-pill);
    overflow: hidden;
  }

  .progress-fill {
    height: 100%;
    background: var(--accent-base);
    border-radius: var(--radius-pill);
    transition: width 300ms ease-out;
  }

  .progress-text {
    text-align: center;
    font-size: 13px;
    font-weight: 600;
    color: var(--text-secondary);
    margin: var(--space-2) 0 0 0;
  }

  .modal-footer {
    display: flex;
    gap: var(--space-3);
    padding: var(--space-5);
    border-top: 1px solid var(--border-subtle);
  }

  .btn {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-md);
    border: none;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: all var(--transition-base);
  }

  .btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .btn-secondary {
    background: var(--bg-ui);
    color: var(--text-primary);
  }

  .btn-secondary:hover:not(:disabled) {
    background: var(--bg-hover);
  }

  .btn-primary {
    background: var(--accent-base);
    color: white;
  }

  .btn-primary:hover:not(:disabled) {
    background: var(--accent-hover);
  }

  :global(.spin) {
    animation: spin 1s linear infinite;
  }

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes slideUp {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
</style>
