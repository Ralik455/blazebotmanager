<script>
  import { Send, Play, Square, RotateCw, Trash2 } from '@lucide/svelte';
  import { tauriStore } from '../stores/tauri';
  import { locale } from '../stores/locale';
  import { t } from '../i18n/translations';
  
  let command = '';
  let history = [];
  let historyIndex = -1;
  let outputEl;
  let isUserScrolling = false;
  let lastScrollTop = 0;

  $: recentLogs = $tauriStore.logs.slice(-200);
  $: botOnline = $tauriStore.status?.status === 'online';
  $: botConnecting = $tauriStore.status?.status === 'connecting' || $tauriStore.status?.status === 'starting';
  $: canSend = command.trim().length > 0;
  
  // Отладка
  $: console.log('Bot status:', $tauriStore.status?.status, 'botOnline:', botOnline, 'command:', command, 'canSend:', canSend);

  // Автоскролл только если пользователь внизу
  $: if (recentLogs.length && outputEl && !isUserScrolling) {
    setTimeout(() => {
      if (outputEl && !isUserScrolling) {
        outputEl.scrollTop = outputEl.scrollHeight;
      }
    }, 10);
  }
  
  function handleScroll(event) {
    if (!outputEl) return;
    
    // Определяем направление скролла
    const currentScrollTop = outputEl.scrollTop;
    const scrollingUp = currentScrollTop < lastScrollTop;
    lastScrollTop = currentScrollTop;
    
    // Если скроллим вверх - блокируем автоскролл
    if (scrollingUp) {
      isUserScrolling = true;
    } else {
      // Если скроллим вниз - проверяем достигли ли дна
      const isAtBottom = outputEl.scrollHeight - outputEl.scrollTop - outputEl.clientHeight < 10;
      if (isAtBottom) {
        isUserScrolling = false;
      }
    }
  }

  function startBot() {
    tauriStore.startBot();
  }

  function stopBot() {
    tauriStore.stopBot();
  }

  function restartBot() {
    tauriStore.stopBot();
    setTimeout(() => {
      tauriStore.startBot();
    }, 1000);
  }

  function clearConsole() {
    tauriStore.clearLogs();
    isUserScrolling = false;
  }

  function sendCommand() {
    if (!canSend) return;
    
    history.push(command);
    historyIndex = history.length;
    
    tauriStore.sendCommand(command);
    command = '';
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendCommand();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (historyIndex > 0) {
        historyIndex--;
        command = history[historyIndex];
      }
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (historyIndex < history.length - 1) {
        historyIndex++;
        command = history[historyIndex];
      } else {
        historyIndex = history.length;
        command = '';
      }
    }
  }

  function formatTimestamp(timestamp) {
    const date = new Date(timestamp);
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    const s = String(date.getSeconds()).padStart(2, '0');
    return `${h}:${m}:${s}`;
  }
</script>

<div class="console">
  <div class="controls">
    <button 
      class="control-btn start"
      on:click={startBot}
      disabled={botOnline || botConnecting}
      aria-label={t($locale, 'console.controls.start')}
    >
      <Play size={14} strokeWidth={2.5} />
      <span>{t($locale, 'console.controls.start')}</span>
    </button>
    
    <button 
      class="control-btn restart"
      on:click={restartBot}
      disabled={!botOnline && !botConnecting}
      aria-label={t($locale, 'console.controls.restart')}
    >
      <RotateCw size={14} strokeWidth={2.5} />
      <span>{t($locale, 'console.controls.restart')}</span>
    </button>
    
    <button 
      class="control-btn stop"
      on:click={stopBot}
      disabled={!botOnline && !botConnecting}
      aria-label={t($locale, 'console.controls.stop')}
    >
      <Square size={14} strokeWidth={2.5} />
      <span>{t($locale, 'console.controls.stop')}</span>
    </button>

    <div class="divider"></div>
    
    <button 
      class="control-btn clear"
      on:click={clearConsole}
      aria-label={t($locale, 'console.controls.clear')}
    >
      <Trash2 size={14} strokeWidth={2.5} />
      <span>{t($locale, 'console.controls.clear')}</span>
    </button>
  </div>

  <div class="output-container">
    <div class="output" bind:this={outputEl} on:scroll={handleScroll}>
      {#if recentLogs.length === 0}
        <div class="empty">
          <span class="empty-text">{t($locale, 'console.empty')}</span>
        </div>
      {:else}
        {#each recentLogs as log (log.id)}
          <div class="log-line">
            <span class="log-time mono">{formatTimestamp(log.timestamp)}</span>
            {#if log.formatted_html}
              <span class="log-message selectable" contenteditable="false">{@html log.formatted_html}</span>
            {:else}
              <span class="log-message selectable">{log.message}</span>
            {/if}
          </div>
        {/each}
      {/if}
    </div>
  </div>

  <div class="input-container">
    <div class="input-pill">
      <span class="prompt mono">$</span>
      <input
        type="text"
        class="input mono selectable"
        bind:value={command}
        on:keydown={handleKeyDown}
        placeholder={botOnline ? t($locale, 'console.placeholder') : t($locale, 'console.placeholderOffline')}
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
      />
      <button 
        class="send-btn"
        on:click={sendCommand}
        disabled={!canSend}
        aria-label="Send command"
      >
        <Send size={14} strokeWidth={2.5} />
      </button>
    </div>
  </div>
</div>

<style>
  .console {
    display: flex;
    flex-direction: column;
    height: 100%;
    gap: var(--space-4);
  }

  .controls {
    display: flex;
    gap: var(--space-2);
    flex-shrink: 0;
  }

  .control-btn {
    padding: var(--space-2) var(--space-4);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: all var(--transition-base);
    display: flex;
    align-items: center;
    gap: var(--space-2);
    box-shadow: var(--shadow-sm);
    background: var(--bg-float);
    color: var(--text-primary);
  }

  .control-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .control-btn.start {
    background: var(--success-base);
    border-color: var(--success-base);
    color: white;
  }

  .control-btn.start:hover:not(:disabled) {
    transform: scale(1.02);
    box-shadow: var(--shadow-md);
  }

  .control-btn.restart {
    background: var(--warning-base);
    border-color: var(--warning-base);
    color: white;
  }

  .control-btn.restart:hover:not(:disabled) {
    transform: scale(1.02);
    box-shadow: var(--shadow-md);
  }

  .control-btn.stop {
    background: var(--error-base);
    border-color: var(--error-base);
    color: white;
  }

  .control-btn.stop:hover:not(:disabled) {
    transform: scale(1.02);
    box-shadow: var(--shadow-md);
  }

  .control-btn.clear:hover:not(:disabled) {
    background: var(--bg-hover);
    transform: scale(1.02);
  }

  .divider {
    width: 1px;
    background: var(--border-subtle);
    margin: 0 var(--space-1);
  }

  .output-container {
    flex: 1;
    background: var(--bg-float);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-lg);
    overflow: hidden;
    box-shadow: var(--shadow-md);
  }

  .output {
    height: 100%;
    padding: var(--space-4);
    overflow-y: auto;
  }

  .empty {
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .empty-text {
    color: var(--text-tertiary);
    font-size: 12px;
  }

  .log-line {
    display: flex;
    gap: var(--space-3);
    margin-bottom: 1px;
    padding: var(--space-1) var(--space-2);
    font-size: 12px;
    line-height: 1.6;
    border-radius: var(--radius-sm);
    transition: background-color 100ms ease;
  }

  .log-line:hover {
    background: rgba(255, 255, 255, 0.03) !important;
  }

  .log-time {
    color: var(--text-quaternary);
    flex-shrink: 0;
    font-variant-numeric: tabular-nums;
  }

  .log-message {
    color: #FFFFFF;
    word-break: break-word;
    flex: 1;
    font-weight: 400;
  }

  .input-container {
    flex-shrink: 0;
  }

  .input-pill {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    background: var(--bg-float);
    border: 1px solid var(--border-ui);
    border-radius: var(--radius-pill);
    padding: var(--space-2) var(--space-4);
    transition: border-color 140ms var(--ease-out);
    box-shadow: var(--shadow-md);
  }

  .input-pill:focus-within {
    border-color: var(--accent-base);
  }

  .prompt {
    color: var(--accent-base);
    font-size: 13px;
    font-weight: 600;
    flex-shrink: 0;
  }

  .input {
    flex: 1;
    background: transparent;
    border: none;
    outline: none;
    color: var(--text-primary);
    font-size: 13px;
    min-width: 0;
  }

  .input::placeholder {
    color: var(--text-tertiary);
  }

  .send-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--space-2);
    background: var(--accent-base);
    color: white;
    border: none;
    border-radius: 50%;
    cursor: pointer;
    flex-shrink: 0;
    transition: background-color 140ms var(--ease-out),
                transform 120ms var(--ease-out);
  }

  .send-btn:hover:not(:disabled) {
    background: var(--accent-hover);
  }

  .send-btn:active:not(:disabled) {
    transform: scale(0.97);
  }

  .send-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  
  .input:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>
