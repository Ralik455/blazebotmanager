<script>
  import { Monitor, Palette } from '@lucide/svelte';
  import { themeStore } from '../stores/theme';
  import { locale } from '../stores/locale';
  import { t } from '../i18n/translations';
  
  $: themes = [
    { value: 'light', label: t($locale, 'settings.themeLight') },
    { value: 'dark', label: t($locale, 'settings.themeDark') }
  ];
  
  const languages = [
    { value: 'en', label: 'English', flag: '🇺🇸' },
    { value: 'ru', label: 'Русский', flag: '🇷🇺' },
    { value: 'uk', label: 'Українська', flag: '🇺🇦' }
  ];
</script>

<div class="app-settings">
  <div class="content-wrapper">
    <div class="section">
      <h2 class="section-title">{t($locale, 'settings.appearance')}</h2>
      
      <div class="form-row">
        <label class="form-label">{t($locale, 'settings.theme')}</label>
        <div class="theme-options">
          {#each themes as theme}
            <button
              class="theme-btn"
              class:active={$themeStore === theme.value}
              on:click={() => themeStore.set(theme.value)}
            >
              <Palette size={14} strokeWidth={2} />
              <span>{theme.label}</span>
            </button>
          {/each}
        </div>
      </div>
    </div>

    <div class="section">
      <h2 class="section-title">{t($locale, 'settings.language')}</h2>
      
      <div class="form-row">
        <label class="form-label">{t($locale, 'settings.language')}</label>
        <div class="language-options">
          {#each languages as lang}
            <button
              class="language-btn"
              class:active={$locale === lang.value}
              on:click={() => locale.set(lang.value)}
            >
              <span class="flag">{lang.flag}</span>
              <span>{lang.label}</span>
            </button>
          {/each}
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .app-settings {
    display: flex;
    justify-content: center;
    padding: var(--space-6);
    height: 100%;
    overflow-y: auto;
  }

  .content-wrapper {
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
    max-width: 640px;
    width: 100%;
    animation: fadeIn 180ms var(--ease-out);
  }

  .section {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .section-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--text-primary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .form-row {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .form-label {
    font-size: 12px;
    color: var(--text-secondary);
    font-weight: 500;
  }

  .theme-options,
  .language-options {
    display: flex;
    gap: var(--space-2);
    flex-wrap: wrap;
  }

  .theme-btn,
  .language-btn {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-4);
    background: var(--bg-float);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    font-size: 13px;
    font-weight: 500;
    color: var(--text-secondary);
    cursor: pointer;
    transition: all var(--transition-base);
    box-shadow: var(--shadow-sm);
  }

  .theme-btn:hover,
  .language-btn:hover {
    border-color: var(--border-ui);
    color: var(--text-primary);
    transform: translateY(-1px);
    box-shadow: var(--shadow-md);
  }

  .theme-btn.active,
  .language-btn.active {
    background: var(--accent-base);
    border-color: var(--accent-base);
    color: white;
  }

  .flag {
    font-size: 18px;
    line-height: 1;
  }
</style>
