<script>
  import { onMount } from 'svelte';
  import { invoke } from '@tauri-apps/api/core';
  import { Download, AlertCircle, CheckCircle } from '@lucide/svelte';
  import { locale } from '../stores/locale';

  let nodeInstalled = false;
  let nodeVersion = '';
  let checking = true;
  let installing = false;
  let installProgress = 0;

  onMount(async () => {
    await checkNodeJs();
  });

  async function checkNodeJs() {
    checking = true;
    try {
      nodeInstalled = await invoke('check_nodejs_installed');
      if (nodeInstalled) {
        nodeVersion = await invoke('get_nodejs_version');
      }
    } catch (error) {
      console.error('Failed to check Node.js:', error);
      nodeInstalled = false;
    } finally {
      checking = false;
    }
  }

  async function installNodeJs() {
    installing = true;
    installProgress = 0;

    try {
      // Симуляция установки Node.js
      // В реальной версии здесь будет скачивание и запуск установщика
      for (let i = 0; i <= 100; i += 5) {
        installProgress = i;
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      // После установки перепроверяем
      await checkNodeJs();
    } catch (error) {
      console.error('Failed to install Node.js:', error);
    } finally {
      installing = false;
    }
  }
</script>

{#if !checking && !nodeInstalled}
  <div class="node-check-overlay">
    <div class="node-check-modal">
      <div class="icon-container error">
        <AlertCircle size={48} />
      </div>

      <h1 class="title">
        {$locale === 'en' ? 'Node.js Required' : $locale === 'ru' ? 'Требуется Node.js' : 'Потрібен Node.js'}
      </h1>

      <p class="description">
        {$locale === 'en' 
          ? 'BlazeBotManager requires Node.js to run the Minecraft bot. Please install Node.js to continue.' 
          : $locale === 'ru' 
          ? 'BlazeBotManager требует Node.js для работы Minecraft бота. Пожалуйста, установите Node.js для продолжения.' 
          : 'BlazeBotManager потребує Node.js для роботи Minecraft бота. Будь ласка, встановіть Node.js для продовження.'}
      </p>

      {#if installing}
        <div class="progress-container">
          <div class="progress-bar">
            <div class="progress-fill" style="width: {installProgress}%"></div>
          </div>
          <p class="progress-text">
            {$locale === 'en' ? 'Installing...' : $locale === 'ru' ? 'Установка...' : 'Встановлення...'} {installProgress}%
          </p>
        </div>
      {:else}
        <button class="install-btn" on:click={installNodeJs}>
          <Download size={20} />
          {$locale === 'en' ? 'Install Node.js' : $locale === 'ru' ? 'Установить Node.js' : 'Встановити Node.js'}
        </button>
      {/if}

      <p class="note">
        {$locale === 'en' 
          ? 'Recommended: Node.js 20 LTS or Node.js 22 LTS' 
          : $locale === 'ru' 
          ? 'Рекомендуется: Node.js 20 LTS или Node.js 22 LTS' 
          : 'Рекомендується: Node.js 20 LTS або Node.js 22 LTS'}
      </p>
    </div>
  </div>
{:else if !checking && nodeInstalled}
  <div class="node-status">
    <CheckCircle size={16} />
    <span>Node.js {nodeVersion}</span>
  </div>
{/if}

<style>
  .node-check-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: var(--bg-base);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
  }

  .node-check-modal {
    max-width: 500px;
    text-align: center;
    padding: var(--space-8);
  }

  .icon-container {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 80px;
    height: 80px;
    border-radius: var(--radius-pill);
    margin-bottom: var(--space-5);
  }

  .icon-container.error {
    background: var(--error-subtle);
    color: var(--error-base);
  }

  .title {
    font-size: 24px;
    font-weight: 700;
    color: var(--text-primary);
    margin: 0 0 var(--space-3) 0;
  }

  .description {
    font-size: 15px;
    line-height: 1.6;
    color: var(--text-secondary);
    margin: 0 0 var(--space-6) 0;
  }

  .install-btn {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-4) var(--space-6);
    background: var(--accent-base);
    color: white;
    border: none;
    border-radius: var(--radius-md);
    font-size: 15px;
    font-weight: 600;
    cursor: pointer;
    transition: all var(--transition-base);
    margin-bottom: var(--space-4);
  }

  .install-btn:hover {
    background: var(--accent-hover);
    transform: translateY(-2px);
    box-shadow: var(--shadow-lg);
  }

  .progress-container {
    width: 100%;
    max-width: 300px;
    margin: 0 auto var(--space-4) auto;
  }

  .progress-bar {
    width: 100%;
    height: 8px;
    background: var(--bg-ui);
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
    font-size: 14px;
    font-weight: 600;
    color: var(--text-secondary);
    margin: var(--space-2) 0 0 0;
  }

  .note {
    font-size: 13px;
    color: var(--text-tertiary);
    margin: 0;
  }

  .node-status {
    position: fixed;
    bottom: var(--space-4);
    right: var(--space-4);
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    background: var(--success-subtle);
    color: var(--success-base);
    border-radius: var(--radius-pill);
    font-size: 12px;
    font-weight: 600;
    z-index: var(--z-toast);
  }
</style>
