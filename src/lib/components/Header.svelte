<script>
  import { locale } from '../stores/locale';
  import { t } from '../i18n/translations';
  
  export let activeView;

  const viewKeys = {
    console: 'console.title',
    logs: 'logs.title',
    stats: 'stats.title',
    inventory: 'inventory.title',
    plugins: 'plugins.title',
    'bot-settings': 'botSettings.title',
    settings: 'settings.title'
  };
</script>

<header class="header">
  <div class="header-left">
    <!-- Пустое место для баланса -->
  </div>

  <div class="header-center">
    <h1 class="title">{t($locale, viewKeys[activeView])}</h1>
  </div>

  <div class="header-right">
    <!-- Пустое место для симметрии -->
  </div>
</header>

<style>
  .header {
    height: 72px;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    padding: 0 var(--space-6);
    background: var(--bg-base);
    flex-shrink: 0;
  }

  .header-left {
    /* Пустое место для симметрии */
  }

  .header-center {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .title {
    font-size: 18px;
    font-weight: 600;
    color: var(--text-primary);
    letter-spacing: -0.02em;
  }

  .header-right {
    display: flex;
    align-items: center;
    justify-content: flex-end;
  }
</style>
