<script>
  import { Key, Users, MessageSquare, Zap, Settings as SettingsIcon, X, Brain } from '@lucide/svelte';
  import { locale } from '../stores/locale';
  import { invoke } from '@tauri-apps/api/core';
  import { onMount } from 'svelte';
  import CodeEditor from './CodeEditor.svelte';
  
  let plugins = [
    {
      id: 'auth',
      name: { en: 'Auth & Registration', ru: 'Авторизация и регистрация', uk: 'Авторизація та реєстрація' },
      description: { en: 'Automatic login and registration on server', ru: 'Автоматический вход и регистрация на сервере', uk: 'Автоматичний вхід та реєстрація на сервері' },
      icon: Key,
      enabled: false,
      config: {
        registerCommand: '/register {password} {password}',
        loginCommand: '/login {password}',
        autoRegister: true
      }
    },
    {
      id: 'clan-promo',
      name: { en: 'Clan Promotion', ru: 'Пиар клана', uk: 'Піар клану' },
      description: { en: 'Promote your clan in chat with custom messages', ru: 'Продвижение вашего клана в чате с кастомными сообщениями', uk: 'Просування вашого клану в чаті з кастомними повідомленнями' },
      icon: Users,
      enabled: false,
      config: {
        interval: 300,
        chatType: 'clan',
        messages: [
          { en: 'Join our clan! Best community on server!', ru: 'Вступай в наш клан! Лучшее сообщество на сервере!', uk: 'Вступай в наш клан! Найкраща спільнота на сервері!' }
        ]
      }
    },
    {
      id: 'clan-commands',
      name: { en: 'Clan Chat Commands', ru: 'Команды в клан чате', uk: 'Команди в клан чаті' },
      description: { en: 'Execute custom commands in clan chat', ru: 'Выполнение кастомных команд в клан чате', uk: 'Виконання кастомних команд в клан чаті' },
      icon: MessageSquare,
      enabled: false,
      config: {
        cooldown: 3,
        commands: [
          { name: 'привет', response: 'Привет, {sender}!' },
          { name: 'кубик', response: 'Выпало: {random:1-6}' }
        ]
      }
    },
    {
      id: 'ai-chat',
      name: { en: 'AI Chat Assistant', ru: 'ИИ чат-ассистент', uk: 'ШІ чат-асистент' },
      description: { en: 'AI-powered chat bot with customizable provider and model', ru: 'Чат-бот на основе ИИ с настраиваемым провайдером и моделью', uk: 'Чат-бот на основі ШІ з налаштовуваним провайдером та моделлю' },
      icon: Brain,
      enabled: false,
      config: {
        provider: 'openrouter',
        apiKey: '',
        model: 'anthropic/claude-3.5-sonnet',
        customApiUrl: '',
        systemPrompt: 'You are a helpful Minecraft bot assistant. Keep responses short and friendly.',
        thinkingMessage: { en: 'Thinking...', ru: 'Думаю...', uk: 'Думаю...' },
        responsePrefix: { en: '[AI] {ai_response}', ru: '[ИИ] {ai_response}', uk: '[ШІ] {ai_response}' },
        errorMessage: { en: 'Error: {error}', ru: 'Ошибка: {error}', uk: 'Помилка: {error}' },
        cooldown: 5,
        maxTokens: 500
      }
    },
    {
      id: 'math-solver',
      name: { en: 'Math Problem Solver', ru: 'Автоматический решатель примеров', uk: 'Автоматичний розв\'язувач прикладів' },
      description: { en: 'Automatically solves math problems from chat events', ru: 'Автоматически решает математические примеры из чата', uk: 'Автоматично розв\'язує математичні приклади з чату' },
      icon: Brain,
      enabled: false,
      config: {
        delay: 5,
        triggerPattern: 'Chat Game » Решите пример: (.*?)\\. Ответ',
        winnerPattern: 'Chat Game » Победил игрок'
      }
    }
  ];

  let activeModal = null;
  let pluginsLoaded = false;
  let isCreatingCommand = false;
  let newCommandName = '';
  let editingCommandIndex = null;
  let deletingCommandIndex = null;

  onMount(async () => {
    await loadPlugins();
  });

  async function loadPlugins() {
    try {
      const saved = await invoke('get_plugins_config');
      if (saved && saved.length > 0) {
        // Merge saved state with default
        plugins = plugins.map(plugin => {
          const savedPlugin = saved.find(p => p.id === plugin.id);
          return savedPlugin ? { ...plugin, ...savedPlugin } : plugin;
        });
      }
      pluginsLoaded = true;
    } catch (error) {
      console.error('Failed to load plugins:', error);
      pluginsLoaded = true;
    }
  }

  async function savePlugins() {
    if (!pluginsLoaded) return; // Не сохраняем до загрузки
    
    try {
      await invoke('save_plugins_config', { plugins });
    } catch (error) {
      console.error('Failed to save plugins:', error);
    }
  }

  let saveTimeout;
  
  // Дебаунс автосохранения - сохраняем только через 500мс после последнего изменения
  $: if (pluginsLoaded && plugins) {
    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
      savePlugins();
    }, 500);
  }

  function togglePlugin(pluginId) {
    plugins = plugins.map(p => 
      p.id === pluginId ? { ...p, enabled: !p.enabled } : p
    );
  }

  function openSettings(pluginId) {
    activeModal = pluginId;
  }

  function closeModal() {
    activeModal = null;
  }

  function addMessage(pluginId) {
    plugins = plugins.map(p => {
      if (p.id === pluginId && p.config.messages) {
        return {
          ...p,
          config: {
            ...p.config,
            messages: [...p.config.messages, { en: '', ru: '', uk: '' }]
          }
        };
      }
      return p;
    });
  }

  function removeMessage(pluginId, index) {
    plugins = plugins.map(p => {
      if (p.id === pluginId && p.config.messages) {
        return {
          ...p,
          config: {
            ...p.config,
            messages: p.config.messages.filter((_, i) => i !== index)
          }
        };
      }
      return p;
    });
  }

  function addCommand(pluginId) {
    isCreatingCommand = true;
    newCommandName = '';
    editingCommandIndex = null;
  }

  function createCommand() {
    if (!newCommandName.trim()) return;
    
    plugins = plugins.map(p => {
      if (p.id === activeModal && p.config.commands) {
        const newCommand = {
          name: newCommandName.trim(),
          response: `return "Привет, " + sender + "!";`
        };
        return {
          ...p,
          config: {
            ...p.config,
            commands: [...p.config.commands, newCommand]
          }
        };
      }
      return p;
    });
    
    isCreatingCommand = false;
    newCommandName = '';
    // Открываем редактор для новой команды
    const plugin = plugins.find(p => p.id === activeModal);
    if (plugin && plugin.config.commands) {
      editingCommandIndex = plugin.config.commands.length - 1;
    }
  }

  function editCommand(index) {
    editingCommandIndex = index;
  }

  function closeCommandEditor() {
    editingCommandIndex = null;
  }

  function cancelCreateCommand() {
    isCreatingCommand = false;
    newCommandName = '';
  }

  function removeCommand(pluginId, index) {
    deletingCommandIndex = index;
  }

  function confirmDeleteCommand() {
    if (deletingCommandIndex === null) return;
    
    plugins = plugins.map(p => {
      if (p.id === activeModal && p.config.commands) {
        return {
          ...p,
          config: {
            ...p.config,
            commands: p.config.commands.filter((_, i) => i !== deletingCommandIndex)
          }
        };
      }
      return p;
    });
    
    deletingCommandIndex = null;
  }

  function cancelDeleteCommand() {
    deletingCommandIndex = null;
  }

  function autoResize(event) {
    const textarea = event.target;
    textarea.style.height = 'auto';
    textarea.style.height = textarea.scrollHeight + 'px';
  }

  $: activePlugin = plugins.find(p => p.id === activeModal);
</script>

<div class="plugins">
  <div class="content-wrapper">
    <div class="section">
      <h2 class="section-title">
        {$locale === 'en' ? 'Available Plugins' : $locale === 'ru' ? 'Доступные плагины' : 'Доступні плагіни'}
      </h2>
      
      <div class="plugins-grid">
        {#each plugins as plugin}
          <div class="plugin-card" class:enabled={plugin.enabled}>
            <div class="plugin-header">
              <div class="plugin-icon">
                <svelte:component this={plugin.icon} size={20} strokeWidth={2} />
              </div>
              <div class="plugin-info">
                <h3 class="plugin-name">{plugin.name[$locale]}</h3>
                <p class="plugin-description">{plugin.description[$locale]}</p>
              </div>
            </div>
            
            <div class="plugin-footer">
              <label class="toggle-switch">
                <input 
                  type="checkbox" 
                  checked={plugin.enabled}
                  on:change={() => togglePlugin(plugin.id)}
                />
                <span class="toggle-slider"></span>
              </label>
              <span class="plugin-status">
                {plugin.enabled ? 
                  ($locale === 'en' ? 'Enabled' : $locale === 'ru' ? 'Включен' : 'Увімкнено') : 
                  ($locale === 'en' ? 'Disabled' : $locale === 'ru' ? 'Выключен' : 'Вимкнено')
                }
              </span>
              
              <button 
                class="settings-btn" 
                class:visible={plugin.enabled}
                on:click={() => openSettings(plugin.id)}
                aria-label="Plugin settings"
                disabled={!plugin.enabled}
              >
                <SettingsIcon size={16} strokeWidth={2} />
              </button>
            </div>
          </div>
        {/each}
      </div>
    </div>

    <div class="coming-soon">
      <Zap size={32} strokeWidth={2} />
      <div class="coming-soon-text">
        {$locale === 'en' ? 'More plugins coming soon' : 
         $locale === 'ru' ? 'Скоро будет больше плагинов' : 
         'Скоро буде більше плагінів'}
      </div>
    </div>
  </div>
</div>

{#if activeModal && activePlugin}
  <div class="modal-overlay" on:click={closeModal}>
    <div class="modal-content" on:click|stopPropagation>
      <div class="modal-header">
        <div class="modal-title-row">
          <div class="modal-icon">
            <svelte:component this={activePlugin.icon} size={20} strokeWidth={2} />
          </div>
          <h2 class="modal-title">{activePlugin.name[$locale]}</h2>
        </div>
        <button class="close-btn" on:click={closeModal}>
          <X size={20} strokeWidth={2} />
        </button>
      </div>

      <div class="modal-body">
        {#if activePlugin.id === 'auth'}
          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'Register command' : $locale === 'ru' ? 'Команда регистрации' : 'Команда реєстрації'}
            </label>
            <div class="input-pill">
              <input 
                class="pill-input mono" 
                bind:value={activePlugin.config.registerCommand}
                placeholder="/register &#123;password&#125; &#123;password&#125;"
              />
            </div>
          </div>

          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'Login command' : $locale === 'ru' ? 'Команда входа' : 'Команда входу'}
            </label>
            <div class="input-pill">
              <input 
                class="pill-input mono" 
                bind:value={activePlugin.config.loginCommand}
                placeholder="/login &#123;password&#125;"
              />
            </div>
          </div>

          <label class="checkbox-setting">
            <input type="checkbox" bind:checked={activePlugin.config.autoRegister} />
            <span>
              {$locale === 'en' ? 'Auto register if not registered' : 
               $locale === 'ru' ? 'Автоматическая регистрация если не зарегистрирован' : 
               'Автоматична реєстрація якщо не зареєстрований'}
            </span>
          </label>
        {:else if activePlugin.id === 'clan-promo'}
          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'Interval (seconds)' : $locale === 'ru' ? 'Интервал (секунды)' : 'Інтервал (секунди)'}
            </label>
            <div class="input-pill">
              <input 
                class="pill-input mono" 
                type="number"
                bind:value={activePlugin.config.interval}
                min="30"
              />
            </div>
          </div>

          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'Chat type' : $locale === 'ru' ? 'Тип чата' : 'Тип чату'}
            </label>
            <div class="select-pill">
              <select class="pill-select" bind:value={activePlugin.config.chatType}>
                <option value="clan">
                  {$locale === 'en' ? 'Clan chat (/cc)' : $locale === 'ru' ? 'Клан чат (/cc)' : 'Клан чат (/cc)'}
                </option>
                <option value="global">
                  {$locale === 'en' ? 'Global chat' : $locale === 'ru' ? 'Общий чат' : 'Загальний чат'}
                </option>
              </select>
            </div>
          </div>

          <div class="setting-group">
            <div class="setting-header">
              <label class="setting-label">
                {$locale === 'en' ? 'Messages' : $locale === 'ru' ? 'Сообщения' : 'Повідомлення'}
              </label>
              <button class="add-btn" on:click={() => addMessage(activePlugin.id)}>
                {$locale === 'en' ? '+ Add' : $locale === 'ru' ? '+ Добавить' : '+ Додати'}
              </button>
            </div>
            
            {#each activePlugin.config.messages as message, i}
              <div class="message-item">
                <div class="input-pill flex-1">
                  <input 
                    class="pill-input" 
                    bind:value={message[$locale]}
                    placeholder={$locale === 'en' ? 'Enter message...' : $locale === 'ru' ? 'Введите сообщение...' : 'Введіть повідомлення...'}
                  />
                </div>
                <button class="remove-btn" on:click={() => removeMessage(activePlugin.id, i)}>×</button>
              </div>
            {/each}
          </div>
        {:else if activePlugin.id === 'clan-commands'}
          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'Cooldown (seconds)' : $locale === 'ru' ? 'Задержка (секунды)' : 'Затримка (секунди)'}
            </label>
            <div class="input-pill">
              <input 
                class="pill-input mono" 
                type="number"
                bind:value={activePlugin.config.cooldown}
                min="1"
              />
            </div>
          </div>

          <div class="setting-group">
            <div class="setting-header">
              <label class="setting-label">
                {$locale === 'en' ? 'Commands' : $locale === 'ru' ? 'Команды' : 'Команди'}
              </label>
              <button class="add-btn" on:click={() => addCommand(activePlugin.id)}>
                {$locale === 'en' ? '+ Add' : $locale === 'ru' ? '+ Добавить' : '+ Додати'}
              </button>
            </div>
            
            <div class="commands-list">
              {#each activePlugin.config.commands as cmd, i}
                <div class="command-list-item">
                  <span class="command-name">{cmd.name}</span>
                  <div class="command-actions">
                    <button class="edit-command-btn" on:click={() => editCommand(i)}>
                      {$locale === 'en' ? 'Edit' : $locale === 'ru' ? 'Редактировать' : 'Редагувати'}
                    </button>
                    <button class="remove-btn" on:click={() => removeCommand(activePlugin.id, i)}>×</button>
                  </div>
                </div>
              {/each}
            </div>
          </div>
        {:else if activePlugin.id === 'ai-chat'}
          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'AI Provider' : $locale === 'ru' ? 'Провайдер ИИ' : 'Провайдер ШІ'}
            </label>
            <div class="select-pill">
              <select class="pill-select" bind:value={activePlugin.config.provider}>
                <option value="openrouter">OpenRouter</option>
                <option value="openai">ChatGPT (OpenAI)</option>
                <option value="gemini">Google Gemini</option>
                <option value="anthropic">Claude (Anthropic)</option>
                <option value="custom">
                  {$locale === 'en' ? 'Custom API' : $locale === 'ru' ? 'Свой API' : 'Власний API'}
                </option>
              </select>
            </div>
          </div>

          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'API Key' : $locale === 'ru' ? 'API ключ' : 'API ключ'}
            </label>
            <div class="input-pill">
              <input 
                class="pill-input mono" 
                type="password"
                bind:value={activePlugin.config.apiKey}
                placeholder="sk-..."
              />
            </div>
          </div>

          {#if activePlugin.config.provider === 'custom'}
            <div class="setting-group">
              <label class="setting-label">
                {$locale === 'en' ? 'Custom API URL' : $locale === 'ru' ? 'URL кастомного API' : 'URL кастомного API'}
              </label>
              <div class="input-pill">
                <input 
                  class="pill-input mono" 
                  bind:value={activePlugin.config.customApiUrl}
                  placeholder="https://api.example.com/v1/chat/completions"
                />
              </div>
            </div>
          {/if}

          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'Model Name' : $locale === 'ru' ? 'Название модели' : 'Назва моделі'}
            </label>
            <div class="input-pill">
              <input 
                class="pill-input mono" 
                bind:value={activePlugin.config.model}
                placeholder={activePlugin.config.provider === 'openrouter' ? 'anthropic/claude-3.5-sonnet' : 
                            activePlugin.config.provider === 'openai' ? 'gpt-4-turbo' :
                            activePlugin.config.provider === 'gemini' ? 'gemini-pro' :
                            activePlugin.config.provider === 'anthropic' ? 'claude-3-5-sonnet-20241022' : 
                            'model-name'}
              />
            </div>
            <div class="hint-text">
              {#if activePlugin.config.provider === 'openrouter'}
                {$locale === 'en' ? 'Examples: anthropic/claude-3.5-sonnet, openai/gpt-4-turbo, google/gemini-pro' :
                 $locale === 'ru' ? 'Примеры: anthropic/claude-3.5-sonnet, openai/gpt-4-turbo, google/gemini-pro' :
                 'Приклади: anthropic/claude-3.5-sonnet, openai/gpt-4-turbo, google/gemini-pro'}
              {:else if activePlugin.config.provider === 'openai'}
                {$locale === 'en' ? 'Examples: gpt-4-turbo, gpt-4, gpt-3.5-turbo' :
                 $locale === 'ru' ? 'Примеры: gpt-4-turbo, gpt-4, gpt-3.5-turbo' :
                 'Приклади: gpt-4-turbo, gpt-4, gpt-3.5-turbo'}
              {:else if activePlugin.config.provider === 'gemini'}
                {$locale === 'en' ? 'Examples: gemini-pro, gemini-1.5-pro, gemini-1.5-flash' :
                 $locale === 'ru' ? 'Примеры: gemini-pro, gemini-1.5-pro, gemini-1.5-flash' :
                 'Приклади: gemini-pro, gemini-1.5-pro, gemini-1.5-flash'}
              {:else if activePlugin.config.provider === 'anthropic'}
                {$locale === 'en' ? 'Examples: claude-3-5-sonnet-20241022, claude-3-opus-20240229' :
                 $locale === 'ru' ? 'Примеры: claude-3-5-sonnet-20241022, claude-3-opus-20240229' :
                 'Приклади: claude-3-5-sonnet-20241022, claude-3-opus-20240229'}
              {/if}
            </div>
          </div>

          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'System Prompt' : $locale === 'ru' ? 'Системный промпт' : 'Системний промпт'}
            </label>
            <div class="textarea-pill">
              <textarea 
                class="pill-textarea" 
                bind:value={activePlugin.config.systemPrompt}
                placeholder={$locale === 'en' ? 'Enter system prompt for AI...' : 
                           $locale === 'ru' ? 'Введите системный промпт для ИИ...' : 
                           'Введіть системний промпт для ШІ...'}
                rows="4"
              ></textarea>
            </div>
          </div>

          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'Thinking Message' : $locale === 'ru' ? 'Сообщение "думает"' : 'Повідомлення "думає"'}
            </label>
            <div class="input-pill">
              <input 
                class="pill-input" 
                bind:value={activePlugin.config.thinkingMessage[$locale]}
                placeholder={$locale === 'en' ? 'Thinking...' : $locale === 'ru' ? 'Думаю...' : 'Думаю...'}
              />
            </div>
            <div class="hint-text">
              {$locale === 'en' ? 'Sent to clan chat immediately after request' :
               $locale === 'ru' ? 'Отправляется в клан чат сразу после запроса' :
               'Надсилається в клан чат одразу після запиту'}
            </div>
          </div>

          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'Response Message' : $locale === 'ru' ? 'Сообщение ответа' : 'Повідомлення відповіді'}
            </label>
            <div class="input-pill">
              <input 
                class="pill-input" 
                bind:value={activePlugin.config.responsePrefix[$locale]}
                placeholder="[AI] &#123;ai_response&#125;"
              />
            </div>
            <div class="hint-text">
              {$locale === 'en' ? 'Template for AI response. Variables: {ai_response}, {sender}, {query}' :
               $locale === 'ru' ? 'Шаблон для ответа ИИ. Переменные: {ai_response}, {sender}, {query}' :
               'Шаблон для відповіді ШІ. Змінні: {ai_response}, {sender}, {query}'}
            </div>
          </div>

          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'Error Message' : $locale === 'ru' ? 'Сообщение ошибки' : 'Повідомлення помилки'}
            </label>
            <div class="input-pill">
              <input 
                class="pill-input" 
                bind:value={activePlugin.config.errorMessage[$locale]}
                placeholder="Error: &#123;error&#125;"
              />
            </div>
            <div class="hint-text">
              {$locale === 'en' ? 'Sent when API request fails. Variable: {error}' :
               $locale === 'ru' ? 'Отправляется при ошибке запроса к API. Переменная: {error}' :
               'Надсилається при помилці запиту до API. Змінна: {error}'}
            </div>
          </div>

          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'Cooldown (seconds)' : $locale === 'ru' ? 'Задержка (секунды)' : 'Затримка (секунди)'}
            </label>
            <div class="input-pill">
              <input 
                class="pill-input mono" 
                type="number"
                bind:value={activePlugin.config.cooldown}
                min="1"
              />
            </div>
          </div>

          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'Max Tokens' : $locale === 'ru' ? 'Максимум токенов' : 'Максимум токенів'}
            </label>
            <div class="input-pill">
              <input 
                class="pill-input mono" 
                type="number"
                bind:value={activePlugin.config.maxTokens}
                min="100"
                max="4000"
              />
            </div>
            <div class="hint-text">
              {$locale === 'en' ? 'Longer responses = more tokens = higher cost' :
               $locale === 'ru' ? 'Длиннее ответы = больше токенов = выше стоимость' :
               'Довші відповіді = більше токенів = вища вартість'}
            </div>
          </div>
        {:else if activePlugin.id === 'math-solver'}
          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'Trigger Pattern (Regex)' : $locale === 'ru' ? 'Шаблон сообщения (Regex)' : 'Шаблон повідомлення (Regex)'}
            </label>
            <div class="textarea-pill">
              <textarea 
                class="pill-textarea mono" 
                bind:value={activePlugin.config.triggerPattern}
                placeholder="Chat Game » Решите пример: (.*?)\. Ответ"
                rows="2"
              ></textarea>
            </div>
            <div class="hint-text">
              {$locale === 'en' ? 'Regular expression to detect math problems. Must have a capture group () for the expression.' :
               $locale === 'ru' ? 'Регулярное выражение для обнаружения примеров. Должно содержать группу захвата () для выражения.' :
               'Регулярний вираз для виявлення прикладів. Має містити групу захоплення () для виразу.'}
            </div>
          </div>

          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'Winner Pattern (Regex)' : $locale === 'ru' ? 'Шаблон победителя (Regex)' : 'Шаблон переможця (Regex)'}
            </label>
            <div class="input-pill">
              <input 
                class="pill-input mono" 
                bind:value={activePlugin.config.winnerPattern}
                placeholder="Chat Game » Победил игрок"
              />
            </div>
            <div class="hint-text">
              {$locale === 'en' ? 'Pattern to detect when someone else answered. Bot will cancel its answer.' :
               $locale === 'ru' ? 'Шаблон для обнаружения когда кто-то другой ответил. Бот отменит свой ответ.' :
               'Шаблон для виявлення коли хтось інший відповів. Бот скасує свою відповідь.'}
            </div>
          </div>

          <div class="setting-group">
            <label class="setting-label">
              {$locale === 'en' ? 'Answer Delay (seconds)' : $locale === 'ru' ? 'Задержка ответа (секунды)' : 'Затримка відповіді (секунди)'}
            </label>
            <div class="input-pill">
              <input 
                class="pill-input mono" 
                type="number"
                bind:value={activePlugin.config.delay}
                min="0"
                max="30"
              />
            </div>
            <div class="hint-text">
              {$locale === 'en' ? 'Wait before sending answer, so others can try first' :
               $locale === 'ru' ? 'Подождать перед отправкой ответа, чтобы другие могли попытаться' :
               'Почекати перед відправкою відповіді, щоб інші могли спробувати'}
            </div>
          </div>

          <div class="info-box">
            <div class="info-title">
              {$locale === 'en' ? 'Examples' : $locale === 'ru' ? 'Примеры' : 'Приклади'}
            </div>
            <div class="info-text">
              <strong>{$locale === 'en' ? 'MineBlaze/DexLand format:' : $locale === 'ru' ? 'Формат MineBlaze/DexLand:' : 'Формат MineBlaze/DexLand:'}</strong><br>
              <code class="code-example">Chat Game » Решите пример: (.*?)\\. Ответ</code><br><br>
              <strong>{$locale === 'en' ? 'Custom format:' : $locale === 'ru' ? 'Свой формат:' : 'Власний формат:'}</strong><br>
              <code class="code-example">Solve: ([\d+\-*/()]+) =</code><br><br>
              {$locale === 'en' ? 'The () brackets capture the math expression.' :
               $locale === 'ru' ? 'Скобки () захватывают математическое выражение.' :
               'Дужки () захоплюють математичний вираз.'}
            </div>
          </div>

          <div class="info-box">
            <div class="info-title">
              {$locale === 'en' ? 'How it works' : $locale === 'ru' ? 'Как это работает' : 'Як це працює'}
            </div>
            <div class="info-text">
              {$locale === 'en' ? 'Bot detects math problems in chat using your pattern, calculates the result, waits for the delay, and sends the answer automatically. If someone else answers first (detected by winner pattern), the bot cancels its answer.' :
               $locale === 'ru' ? 'Бот обнаруживает математические примеры в чате по вашему шаблону, вычисляет результат, ждет указанную задержку и отправляет ответ автоматически. Если кто-то другой ответит первым (обнаружено по шаблону победителя), бот отменит свой ответ.' :
               'Бот виявляє математичні приклади в чаті за вашим шаблоном, обчислює результат, чекає вказану затримку та надсилає відповідь автоматично. Якщо хтось інший відповість першим (виявлено за шаблоном переможця), бот скасує свою відповідь.'}
            </div>
          </div>

          <div class="info-box warning">
            <div class="info-title">⚠️ {$locale === 'en' ? 'Important' : $locale === 'ru' ? 'Важно' : 'Важливо'}</div>
            <div class="info-text">
              {$locale === 'en' ? 'Only basic arithmetic operations are supported: +, -, *, /, (). Complex expressions or text may not work.' :
               $locale === 'ru' ? 'Поддерживаются только базовые арифметические операции: +, -, *, /, (). Сложные выражения или текст могут не работать.' :
               'Підтримуються лише базові арифметичні операції: +, -, *, /, (). Складні вирази або текст можуть не працювати.'}
            </div>
          </div>
        {/if}
      </div>

      <div class="modal-footer">
        <button class="save-modal-btn" on:click={closeModal}>
          {$locale === 'en' ? 'Save & Close' : $locale === 'ru' ? 'Сохранить и закрыть' : 'Зберегти та закрити'}
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- Модальное окно создания команды -->
{#if isCreatingCommand}
  <div class="modal-overlay" on:click={cancelCreateCommand}>
    <div class="modal-content modal-small" on:click|stopPropagation>
      <div class="modal-header">
        <h2 class="modal-title">
          {$locale === 'en' ? 'New Command' : $locale === 'ru' ? 'Новая команда' : 'Нова команда'}
        </h2>
        <button class="close-btn" on:click={cancelCreateCommand}>
          <X size={20} strokeWidth={2} />
        </button>
      </div>

      <div class="modal-body">
        <div class="setting-group">
          <label class="setting-label">
            {$locale === 'en' ? 'Command Name' : $locale === 'ru' ? 'Название команды' : 'Назва команди'}
          </label>
          <div class="input-pill">
            <input 
              class="pill-input mono" 
              bind:value={newCommandName}
              placeholder={$locale === 'en' ? 'e.g. hello, dice, info' : $locale === 'ru' ? 'например: привет, кубик, инфо' : 'наприклад: привіт, кубик, інфо'}
              on:keydown={(e) => e.key === 'Enter' && createCommand()}
              autofocus
            />
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <button class="cancel-btn" on:click={cancelCreateCommand}>
          {$locale === 'en' ? 'Cancel' : $locale === 'ru' ? 'Отмена' : 'Скасувати'}
        </button>
        <button class="save-modal-btn" on:click={createCommand} disabled={!newCommandName.trim()}>
          {$locale === 'en' ? 'Create' : $locale === 'ru' ? 'Создать' : 'Створити'}
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- Модальное окно редактора кода -->
{#if editingCommandIndex !== null && activePlugin}
  <div class="modal-overlay code-editor-overlay" on:click={closeCommandEditor}>
    <div class="modal-content code-editor-modal" on:click|stopPropagation>
      <div class="modal-header">
        <div class="modal-title-row">
          <h2 class="modal-title">
            {$locale === 'en' ? 'Edit Command' : $locale === 'ru' ? 'Редактирование команды' : 'Редагування команди'}: 
            <span class="command-name-highlight">{activePlugin.config.commands[editingCommandIndex].name}</span>
          </h2>
        </div>
        <button class="close-btn" on:click={closeCommandEditor}>
          <X size={20} strokeWidth={2} />
        </button>
      </div>

      <div class="modal-body code-editor-body">
        <div class="code-editor-wrapper">
          <CodeEditor 
            value={activePlugin.config.commands[editingCommandIndex].response}
            onChange={(newValue) => {
              plugins = plugins.map(p => {
                if (p.id === activeModal) {
                  const commands = [...p.config.commands];
                  commands[editingCommandIndex] = {
                    ...commands[editingCommandIndex],
                    response: newValue
                  };
                  return {
                    ...p,
                    config: {
                      ...p.config,
                      commands
                    }
                  };
                }
                return p;
              });
            }}
          />
        </div>
      </div>

      <div class="modal-footer">
        <button class="save-modal-btn" on:click={closeCommandEditor}>
          {$locale === 'en' ? 'Done' : $locale === 'ru' ? 'Готово' : 'Готово'}
        </button>
      </div>
    </div>
  </div>
{/if}

<!-- Модальное окно подтверждения удаления -->
{#if deletingCommandIndex !== null && activePlugin}
  <div class="modal-overlay" on:click={cancelDeleteCommand}>
    <div class="modal-content modal-small" on:click|stopPropagation>
      <div class="modal-header">
        <h2 class="modal-title">
          {$locale === 'en' ? 'Delete Command' : $locale === 'ru' ? 'Удалить команду' : 'Видалити команду'}
        </h2>
        <button class="close-btn" on:click={cancelDeleteCommand}>
          <X size={20} strokeWidth={2} />
        </button>
      </div>

      <div class="modal-body">
        <p class="confirm-text">
          {$locale === 'en' ? 'Are you sure you want to delete the command' : 
           $locale === 'ru' ? 'Вы точно хотите удалить команду' : 
           'Ви точно хочете видалити команду'} 
          <strong class="command-name-highlight">{activePlugin.config.commands[deletingCommandIndex].name}</strong>?
        </p>
      </div>

      <div class="modal-footer">
        <button class="cancel-btn" on:click={cancelDeleteCommand}>
          {$locale === 'en' ? 'No' : $locale === 'ru' ? 'Нет' : 'Ні'}
        </button>
        <div style="width: var(--space-3);"></div>
        <button class="delete-confirm-btn" on:click={confirmDeleteCommand}>
          {$locale === 'en' ? 'Yes' : $locale === 'ru' ? 'Да' : 'Так'}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .plugins {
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
    max-width: 800px;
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

  .plugins-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: var(--space-4);
  }

  .plugin-card {
    padding: var(--space-4);
    background: var(--bg-float);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-lg);
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    box-shadow: var(--shadow-sm);
    position: relative;
    min-height: 160px;
    transition: transform 150ms var(--ease-out), 
                border-color 140ms var(--ease-out);
  }

  .plugin-card::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-md);
    opacity: 0;
    transition: opacity 150ms var(--ease-out);
    pointer-events: none;
  }

  .plugin-card.enabled {
    border-color: var(--accent-base);
    background: var(--accent-subtle);
  }

  .plugin-card:hover {
    transform: translate3d(0, -2px, 0);
  }

  .plugin-card:hover::after {
    opacity: 1;
  }

  .plugin-header {
    display: flex;
    gap: var(--space-3);
  }

  .plugin-icon {
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--bg-secondary);
    border-radius: var(--radius-md);
    color: var(--text-secondary);
    flex-shrink: 0;
  }

  .plugin-card.enabled .plugin-icon {
    background: var(--accent-base);
    color: white;
  }

  .plugin-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .plugin-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .plugin-description {
    font-size: 12px;
    color: var(--text-secondary);
    line-height: 1.5;
    min-height: 36px;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .plugin-footer {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding-top: var(--space-3);
    border-top: 1px solid var(--border-subtle);
    margin-top: auto;
  }

  .plugin-status {
    font-size: 12px;
    font-weight: 500;
    color: var(--text-secondary);
    flex: 1;
  }

  .plugin-card.enabled .plugin-status {
    color: var(--accent-base);
  }

  .settings-btn {
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--bg-secondary);
    border: 1px solid var(--border-subtle);
    border-radius: 50%;
    color: var(--text-secondary);
    cursor: pointer;
    box-shadow: var(--shadow-sm);
    transition: background-color 140ms var(--ease-out),
                border-color 140ms var(--ease-out),
                color 140ms var(--ease-out),
                transform 120ms var(--ease-out),
                opacity 140ms var(--ease-out);
    opacity: 0;
    pointer-events: none;
  }

  .settings-btn.visible {
    opacity: 1;
    pointer-events: auto;
  }

  .settings-btn:disabled {
    opacity: 0;
    pointer-events: none;
  }

  .settings-btn:hover:not(:disabled) {
    background: var(--accent-base);
    color: white;
    border-color: var(--accent-base);
  }

  .settings-btn:active:not(:disabled) {
    transform: scale(0.95);
  }

  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(8px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: var(--space-6);
    animation: fadeIn 200ms var(--ease-out);
  }

  .modal-content {
    background: var(--bg-base);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    max-width: 600px;
    width: 100%;
    max-height: 80vh;
    display: flex;
    flex-direction: column;
    animation: modalSlideIn 240ms var(--ease-out);
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-5);
    border-bottom: 1px solid var(--border-subtle);
  }

  .modal-title-row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  .modal-icon {
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--accent-base);
    color: white;
    border-radius: var(--radius-md);
  }

  .modal-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .close-btn {
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--bg-float);
    border: 1px solid var(--border-subtle);
    border-radius: 50%;
    color: var(--text-secondary);
    cursor: pointer;
    transition: all var(--transition-base);
  }

  .close-btn:hover {
    background: var(--error-base);
    color: white;
    border-color: var(--error-base);
    transform: scale(1.05);
  }

  .modal-body {
    flex: 1;
    overflow-y: auto;
    padding: var(--space-5);
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .modal-footer {
    padding: var(--space-4) var(--space-5);
    border-top: 1px solid var(--border-subtle);
    display: flex;
    justify-content: flex-end;
  }

  .save-modal-btn {
    padding: var(--space-3) var(--space-6);
    background: var(--accent-base);
    color: white;
    border: none;
    border-radius: var(--radius-pill);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: all var(--transition-base);
    box-shadow: var(--shadow-md);
  }

  .save-modal-btn:hover {
    transform: scale(1.02);
    background: var(--accent-hover);
    box-shadow: var(--shadow-lg);
  }

  .setting-group {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .setting-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .setting-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .input-pill,
  .select-pill,
  .textarea-pill {
    background: var(--bg-base);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    padding: var(--space-2) var(--space-3);
    transition: border-color var(--transition-base);
  }

  .textarea-pill {
    border-radius: var(--radius-md);
  }

  .input-pill.flex-1 {
    flex: 1;
  }

  .input-pill:focus-within,
  .select-pill:focus-within,
  .textarea-pill:focus-within {
    border-color: var(--accent-base);
  }

  .pill-input,
  .pill-select,
  .pill-textarea {
    width: 100%;
    background: transparent;
    border: none;
    outline: none;
    color: var(--text-primary);
    font-size: 12px;
    font-family: inherit;
    resize: none;
  }

  .pill-select option {
    background: var(--bg-secondary);
    color: var(--text-primary);
    padding: var(--space-2);
  }

  /* Темная тема для dark mode */
  [data-theme="dark"] .pill-select option {
    background: #2a2a2d;
    color: #e0e0e0;
  }

  /* Светлая тема */
  [data-theme="light"] .pill-select option {
    background: #f5f5f5;
    color: #1a1a1a;
  }

  .pill-input::placeholder,
  .pill-textarea::placeholder {
    color: var(--text-tertiary);
  }

  .checkbox-setting {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    background: var(--bg-base);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    font-size: 12px;
    color: var(--text-primary);
    cursor: pointer;
    transition: all var(--transition-base);
  }

  .checkbox-setting:hover {
    border-color: var(--border-ui);
  }

  .checkbox-setting input[type="checkbox"] {
    width: 14px;
    height: 14px;
    cursor: pointer;
  }

  .add-btn {
    padding: var(--space-1) var(--space-3);
    background: var(--accent-base);
    color: white;
    border: none;
    border-radius: var(--radius-pill);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: all var(--transition-base);
  }

  .add-btn:hover {
    transform: scale(1.05);
    background: var(--accent-hover);
  }

  .message-item,
  .command-item {
    display: flex;
    gap: var(--space-2);
    align-items: center;
  }

  .command-item-block {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-3);
    background: var(--bg-base);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
  }

  .command-row {
    display: flex;
    gap: var(--space-2);
    align-items: center;
  }

  .remove-btn {
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--error-base);
    color: white;
    border: none;
    border-radius: 50%;
    font-size: 18px;
    font-weight: 600;
    line-height: 1;
    cursor: pointer;
    transition: all var(--transition-base);
    flex-shrink: 0;
    padding: 0;
  }

  .remove-btn:hover {
    transform: scale(1.1);
  }

  .hint-text {
    font-size: 11px;
    color: var(--text-tertiary);
    padding: var(--space-2) var(--space-3);
    background: var(--bg-base);
    border-radius: var(--radius-md);
    border: 1px dashed var(--border-subtle);
  }

  .info-box {
    padding: var(--space-4);
    background: var(--bg-base);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .info-box.warning {
    border-color: #ff9800;
    background: rgba(255, 152, 0, 0.05);
  }

  .info-title {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .info-text {
    font-size: 11px;
    color: var(--text-secondary);
    line-height: 1.6;
  }

  .code-example {
    display: inline-block;
    padding: var(--space-1) var(--space-2);
    background: var(--bg-secondary);
    border-radius: var(--radius-sm);
    font-family: 'Courier New', monospace;
    font-size: 11px;
    color: var(--accent-base);
    margin: var(--space-1) 0;
  }

  .commands-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .command-list-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-3) var(--space-4);
    background: var(--bg-base);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    transition: all var(--transition-base);
  }

  .command-list-item:hover {
    border-color: var(--border-ui);
  }

  .command-name {
    font-size: 13px;
    font-weight: 600;
    color: var(--text-primary);
    font-family: 'Courier New', monospace;
  }

  .command-actions {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .edit-command-btn {
    padding: var(--space-2) var(--space-4);
    background: var(--accent-base);
    color: white;
    border: none;
    border-radius: var(--radius-pill);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: all var(--transition-base);
  }

  .edit-command-btn:hover {
    transform: scale(1.05);
    background: var(--accent-hover);
  }

  .modal-small {
    max-width: 400px;
  }

  .cancel-btn {
    padding: var(--space-3) var(--space-6);
    background: var(--bg-secondary);
    color: var(--text-primary);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: all var(--transition-base);
  }

  .cancel-btn:hover {
    border-color: var(--border-ui);
    background: var(--bg-elevated);
  }

  .code-editor-overlay {
    padding: var(--space-4);
  }

  .code-editor-modal {
    max-width: 90vw;
    max-height: 90vh;
    width: 1000px;
  }

  .code-editor-body {
    padding: 0;
    flex: 1;
    min-height: 0;
  }

  .code-editor-wrapper {
    height: 100%;
    min-height: 500px;
  }

  .command-name-highlight {
    color: var(--accent-base);
    font-family: 'Courier New', monospace;
  }

  .confirm-text {
    font-size: 13px;
    color: var(--text-primary);
    line-height: 1.6;
  }

  .delete-confirm-btn {
    padding: var(--space-3) var(--space-6);
    background: var(--error-base);
    color: white;
    border: none;
    border-radius: var(--radius-pill);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: all var(--transition-base);
  }

  .delete-confirm-btn:hover {
    transform: scale(1.02);
    background: #c53030;
  }

  .code-example {
    display: inline-block;
    padding: var(--space-1) var(--space-2);
    background: var(--bg-secondary);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-sm);
    font-family: var(--font-mono);
    font-size: 10px;
    color: var(--accent-base);
  }

  .toggle-switch {
    position: relative;
    display: inline-block;
    width: 44px;
    height: 24px;
  }

  .toggle-switch input {
    opacity: 0;
    width: 0;
    height: 0;
  }

  .toggle-slider {
    position: absolute;
    cursor: pointer;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: var(--bg-secondary);
    border: 1px solid var(--border-subtle);
    transition: var(--transition-base);
    border-radius: var(--radius-pill);
  }

  .toggle-slider:before {
    position: absolute;
    content: "";
    height: 16px;
    width: 16px;
    left: 3px;
    bottom: 3px;
    background: white;
    transition: var(--transition-base);
    border-radius: 50%;
  }

  input:checked + .toggle-slider {
    background: var(--accent-base);
    border-color: var(--accent-base);
  }

  input:checked + .toggle-slider:before {
    transform: translateX(20px);
  }

  .coming-soon {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    padding: var(--space-6);
    background: var(--bg-float);
    border: 1px dashed var(--border-subtle);
    border-radius: var(--radius-lg);
    color: var(--text-tertiary);
  }

  .coming-soon :global(svg) {
    opacity: 0.5;
  }

  .coming-soon-text {
    font-size: 13px;
    font-weight: 500;
  }
</style>
