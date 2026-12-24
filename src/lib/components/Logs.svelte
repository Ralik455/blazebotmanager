<script>
  import { Search, X, FileText } from '@lucide/svelte';
  import { tauriStore } from '../stores/tauri';
  import { locale } from '../stores/locale';
  import { t } from '../i18n/translations';
  
  let searchQuery = '';
  let levelFilter = 'all';
  let sourceFilter = 'all';

  $: logs = $tauriStore.logs;
  $: sources = [...new Set(logs.map(log => log.source))];
  
  $: filteredLogs = logs.filter(log => {
    const matchesSearch = searchQuery === '' || 
      log.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.source.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesLevel = levelFilter === 'all' || log.level === levelFilter;
    const matchesSource = sourceFilter === 'all' || log.source === sourceFilter;
    
    return matchesSearch && matchesLevel && matchesSource;
  });

  function formatTimestamp(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  function getLevelColor(level) {
    switch (level) {
      case 'success': return 'var(--success)';
      case 'error': return 'var(--error)';
      case 'warning': return 'var(--warning)';
      case 'info': return 'var(--info)';
      case 'chat': return 'var(--accent)';
      case 'command': return '#a78bfa';
      default: return 'var(--text-secondary)';
    }
  }

  function clearFilters() {
    searchQuery = '';
    levelFilter = 'all';
    sourceFilter = 'all';
  }
</script>

<div class="logs">
  <div class="filters">
    <input
      type="text"
      class="search"
      bind:value={searchQuery}
      placeholder={t($locale, 'logs.search')}
    />

    <select class="filter-select" bind:value={levelFilter}>
      <option value="all">{t($locale, 'logs.allLevels')}</option>
      <option value="info">{t($locale, 'logs.levels.info')}</option>
      <option value="success">{t($locale, 'logs.levels.success')}</option>
      <option value="warning">{t($locale, 'logs.levels.warning')}</option>
      <option value="error">{t($locale, 'logs.levels.error')}</option>
      <option value="chat">{t($locale, 'logs.levels.chat')}</option>
      <option value="command">{t($locale, 'logs.levels.command')}</option>
    </select>

    <select class="filter-select" bind:value={sourceFilter}>
      <option value="all">{t($locale, 'logs.allSources')}</option>
      {#each sources as source}
        <option value={source}>{source}</option>
      {/each}
    </select>

    <button class="clear-btn" on:click={clearFilters}>
      {t($locale, 'logs.clear')}
    </button>

    <div class="count">
      {filteredLogs.length} / {logs.length} {t($locale, 'logs.count')}
    </div>
  </div>

  <div class="log-list">
    {#each filteredLogs as log (log.id)}
      <div class="log-item">
        <div class="log-header">
          <span class="log-timestamp">{formatTimestamp(log.timestamp)}</span>
          <span 
            class="log-badge"
            style="background: {getLevelColor(log.level)}22; color: {getLevelColor(log.level)}"
          >
            {log.level}
          </span>
          <span class="log-source-badge">{log.source}</span>
        </div>
        <div class="log-content">{log.message}</div>
      </div>
    {/each}

    {#if filteredLogs.length === 0}
      <div class="empty-state">
        <FileText size={48} class="empty-icon" />
        <div class="empty-text">{t($locale, 'logs.empty')}</div>
      </div>
    {/if}
  </div>
</div>

<style>
  .logs {
    display: flex;
    flex-direction: column;
    height: 100%;
    gap: var(--space-4);
  }

  .filters {
    display: flex;
    gap: var(--space-2);
    align-items: center;
  }

  .search {
    flex: 1;
    padding: var(--space-2) var(--space-4);
    background: var(--bg-float);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    color: var(--text-primary);
    font-size: 13px;
    outline: none;
    transition: border-color 140ms var(--ease-out);
    box-shadow: var(--shadow-sm);
  }

  .search:focus {
    border-color: var(--accent-base);
  }

  .search::placeholder {
    color: var(--text-tertiary);
  }

  .filter-select {
    padding: var(--space-2) var(--space-4);
    background: var(--bg-float);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    color: var(--text-primary);
    font-size: 13px;
    cursor: pointer;
    outline: none;
    box-shadow: var(--shadow-sm);
    transition: border-color 140ms var(--ease-out);
  }

  .filter-select:hover {
    border-color: var(--border-ui);
  }

  .clear-btn {
    padding: var(--space-2) var(--space-4);
    background: var(--bg-float);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    color: var(--text-secondary);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 140ms var(--ease-out),
                border-color 140ms var(--ease-out),
                color 140ms var(--ease-out);
    box-shadow: var(--shadow-sm);
  }

  .clear-btn:hover {
    border-color: var(--border-ui);
    color: var(--text-primary);
  }

  .count {
    padding: var(--space-2) var(--space-4);
    background: var(--bg-float);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    color: var(--text-secondary);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    box-shadow: var(--shadow-sm);
  }

  .log-list {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .log-item {
    padding: var(--space-3) var(--space-4);
    background: var(--bg-float);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-sm);
  }

  .log-header {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin-bottom: var(--space-2);
  }

  .log-timestamp {
    font-size: 11px;
    color: var(--text-tertiary);
    font-variant-numeric: tabular-nums;
  }

  .log-badge {
    padding: 2px var(--space-2);
    border-radius: var(--radius-sm);
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    font-variant-numeric: tabular-nums;
  }

  .log-source-badge {
    padding: 2px var(--space-2);
    background: var(--bg-secondary);
    border-radius: var(--radius-sm);
    font-size: 10px;
    color: var(--text-tertiary);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }

  .log-content {
    font-size: 13px;
    color: var(--text-primary);
    font-variant-numeric: tabular-nums;
    line-height: 1.5;
    word-break: break-word;
  }

  .empty-state {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    color: var(--text-tertiary);
  }

  .empty-state :global(.empty-icon) {
    opacity: 0.3;
  }

  .empty-text {
    font-size: 13px;
    color: var(--text-secondary);
  }
</style>
