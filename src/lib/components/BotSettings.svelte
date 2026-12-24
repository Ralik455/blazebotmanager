<script>
  import { tauriStore } from '../stores/tauri';
  import { locale } from '../stores/locale';
  import { t } from '../i18n/translations';
  import { onMount } from 'svelte';
  
  let config = {
    host: 'localhost',
    port: 25565,
    username: 'Bot',
    password: '',
    version: '1.20.1',
    auth: 'offline',
    commandPrefix: '@бот'
  };

  let configLoaded = false;
  let selectedServer = 'mineblaze';

  const servers = {
    mineblaze: { host: 'mc.mineblaze.net', port: 25565 },
    dexland: { host: 'mc.dexland.org', port: 25565 },
    masedworld: { host: 'mc.MasedWorld.net', port: 25565 },
    custom: { host: '', port: 25565 }
  };

  // Загружаем конфиг только один раз при монтировании
  onMount(async () => {
    // Загружаем из Tauri store
    const tauriConfig = await tauriStore.getConfig();
    if (tauriConfig) {
      config = { ...config, ...tauriConfig };
    }
    
    // Определяем выбранный сервер
    detectSelectedServer();
    
    configLoaded = true;
  });

  function detectSelectedServer() {
    for (const [key, server] of Object.entries(servers)) {
      if (server.host === config.host && server.port === config.port) {
        selectedServer = key;
        return;
      }
    }
    selectedServer = 'custom';
  }

  function onServerChange() {
    if (selectedServer !== 'custom') {
      const server = servers[selectedServer];
      config.host = server.host;
      config.port = server.port;
    }
  }

  // Автосохранение при изменении любого поля
  $: if (configLoaded) {
    saveConfig();
  }

  async function saveConfig() {
    try {
      await tauriStore.updateConfig(config);
    } catch (error) {
      console.error('Failed to save config:', error);
    }
  }
</script>

<div class="bot-settings">
  <div class="content-wrapper">
    <div class="section">
      <h2 class="section-title">{t($locale, 'settings.connection.title')}</h2>
      
      <div class="form-grid">
        <div class="form-row">
          <label class="form-label" for="server">
            {$locale === 'en' ? 'Server' : $locale === 'ru' ? 'Сервер' : 'Сервер'}
          </label>
          <div class="select-pill">
            <select id="server" class="pill-select" bind:value={selectedServer} on:change={onServerChange}>
              <option value="mineblaze">MineBlaze (mc.mineblaze.net)</option>
              <option value="dexland">DexLand (mc.dexland.org)</option>
              <option value="masedworld">MasedWorld (mc.MasedWorld.net)</option>
              <option value="custom">
                {$locale === 'en' ? 'Custom Server' : $locale === 'ru' ? 'Свой сервер' : 'Власний сервер'}
              </option>
            </select>
          </div>
        </div>

        {#if selectedServer === 'custom'}
        <div class="form-row">
          <label class="form-label" for="host">{t($locale, 'settings.connection.host')}</label>
          <div class="input-pill">
            <input
              id="host"
              class="pill-input mono selectable"
              type="text"
              bind:value={config.host}
              placeholder="localhost"
            />
          </div>
        </div>

        <div class="form-row">
          <label class="form-label" for="port">{t($locale, 'settings.connection.port')}</label>
          <div class="input-pill">
            <input
              id="port"
              class="pill-input mono selectable"
              type="number"
              bind:value={config.port}
              placeholder="25565"
            />
          </div>
        </div>
        {/if}

        <div class="form-row">
          <label class="form-label" for="username">{t($locale, 'settings.connection.username')}</label>
          <div class="input-pill">
            <input
              id="username"
              class="pill-input selectable"
              type="text"
              bind:value={config.username}
              placeholder="Bot"
            />
          </div>
        </div>

        <div class="form-row">
          <label class="form-label" for="password">
            {$locale === 'en' ? 'Server password' : $locale === 'ru' ? 'Пароль на сервере' : 'Пароль на сервері'}
          </label>
          <div class="input-pill">
            <input
              id="password"
              class="pill-input mono selectable"
              type="password"
              bind:value={config.password}
            />
          </div>
        </div>

        <div class="form-row">
          <label class="form-label" for="version">{t($locale, 'settings.connection.version')}</label>
          <div class="input-pill">
            <input
              id="version"
              class="pill-input mono selectable"
              type="text"
              bind:value={config.version}
              placeholder="1.20.1"
            />
          </div>
        </div>

        <div class="form-row">
          <label class="form-label" for="auth">{t($locale, 'settings.connection.auth')}</label>
          <div class="select-pill">
            <select id="auth" class="pill-select" bind:value={config.auth}>
              <option value="offline">{t($locale, 'settings.connection.authOffline')}</option>
              <option value="microsoft">{t($locale, 'settings.connection.authMicrosoft')}</option>
            </select>
          </div>
        </div>

        <div class="form-row">
          <label class="form-label" for="commandPrefix">
            {$locale === 'en' ? 'Command Prefix' : $locale === 'ru' ? 'Префикс команд' : 'Префікс команд'}
          </label>
          <div class="input-pill">
            <input
              id="commandPrefix"
              class="pill-input mono selectable"
              type="text"
              bind:value={config.commandPrefix}
              placeholder="@бот"
            />
          </div>
          <p class="form-hint">
            {$locale === 'en' ? 'Prefix for bot commands in clan chat (e.g., "@bot help")' :
             $locale === 'ru' ? 'Префикс для команд бота в клан чате (например, "@бот помощь")' :
             'Префікс для команд бота в клан чаті (наприклад, "@бот допомога")'}
          </p>
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .bot-settings {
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

  .form-grid {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .form-row {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .form-label {
    font-size: 12px;
    color: var(--text-secondary);
    font-weight: 500;
  }

  .input-pill,
  .select-pill {
    background: var(--bg-float);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    padding: var(--space-2) var(--space-4);
    transition: border-color var(--transition-base);
    box-shadow: var(--shadow-sm);
    display: flex;
    align-items: center;
  }

  .input-pill:focus-within,
  .select-pill:focus-within {
    border-color: var(--accent-base);
  }

  .pill-input,
  .pill-select {
    width: 100%;
    background: transparent;
    border: none;
    outline: none;
    color: var(--text-primary);
    font-size: 13px;
    line-height: 1.5;
    padding: 0;
  }

  .pill-select option {
    background: var(--bg-secondary);
    color: var(--text-primary);
    padding: var(--space-2);
  }

  /* Темная тема */
  :global([data-theme="dark"]) .pill-select option {
    background: #2a2a2d;
    color: #e0e0e0;
  }

  /* Светлая тема */
  :global([data-theme="light"]) .pill-select option {
    background: #f5f5f5;
    color: #1a1a1a;
  }

  .pill-input::placeholder {
    color: var(--text-tertiary);
  }

  .form-hint {
    font-size: 11px;
    color: var(--text-tertiary);
    padding-left: var(--space-2);
  }

  .checkbox-pill {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-4);
    background: var(--bg-float);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    font-size: 13px;
    color: var(--text-primary);
    cursor: pointer;
    transition: all var(--transition-base);
    box-shadow: var(--shadow-sm);
  }

  .checkbox-pill:hover {
    border-color: var(--border-ui);
  }

  .checkbox-pill input[type="checkbox"] {
    width: 16px;
    height: 16px;
    cursor: pointer;
    flex-shrink: 0;
  }
</style>
