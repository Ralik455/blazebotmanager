<script>
  import { Activity, Clock, Terminal, AlertCircle, MessageSquare } from '@lucide/svelte';
  import { tauriStore } from '../stores/tauri';
  import { locale } from '../stores/locale';
  import { t } from '../i18n/translations';

  $: stats = $tauriStore.stats;

  function formatBytes(bytes) {
    return `${bytes} MB`;
  }

  function formatNumber(num) {
    return num.toLocaleString('ru-RU');
  }
</script>

<div class="stats">
  {#if stats}
    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-header">
          <Clock size={16} strokeWidth={2} />
          <span class="stat-label">{t($locale, 'stats.uptime')}</span>
        </div>
        <div class="stat-value-pill">
          <span class="stat-value mono">{stats.uptimeFormatted || '0s'}</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-header">
          <Terminal size={16} strokeWidth={2} />
          <span class="stat-label">{t($locale, 'stats.commands')}</span>
        </div>
        <div class="stat-value-pill">
          <span class="stat-value mono">{formatNumber(stats.commandCount)}</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-header">
          <AlertCircle size={16} strokeWidth={2} />
          <span class="stat-label">{t($locale, 'stats.errors')}</span>
        </div>
        <div class="stat-value-pill error">
          <span class="stat-value mono">{formatNumber(stats.errorCount)}</span>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-header">
          <MessageSquare size={16} strokeWidth={2} />
          <span class="stat-label">{t($locale, 'stats.chatMessages')}</span>
        </div>
        <div class="stat-value-pill">
          <span class="stat-value mono">{formatNumber(stats.chatMessageCount)}</span>
        </div>
      </div>
    </div>

    <div class="section">
      <h2 class="section-title">{t($locale, 'stats.memoryUsage')}</h2>
      <div class="detail-grid">
        <div class="detail-pill">
          <span class="detail-label">{t($locale, 'stats.heapUsed')}</span>
          <span class="detail-value mono">{formatBytes(stats.memory.used)}</span>
        </div>
        <div class="detail-pill">
          <span class="detail-label">{t($locale, 'stats.heapTotal')}</span>
          <span class="detail-value mono">{formatBytes(stats.memory.total)}</span>
        </div>
        <div class="detail-pill">
          <span class="detail-label">{t($locale, 'stats.external')}</span>
          <span class="detail-value mono">{formatBytes(stats.memory.external)}</span>
        </div>
      </div>
    </div>

    <div class="section">
      <h2 class="section-title">{t($locale, 'stats.system')}</h2>
      <div class="detail-grid">
        <div class="detail-pill">
          <span class="detail-label">{t($locale, 'stats.platform')}</span>
          <span class="detail-value mono">{stats.system.platform}</span>
        </div>
        <div class="detail-pill">
          <span class="detail-label">{t($locale, 'stats.architecture')}</span>
          <span class="detail-value mono">{stats.system.arch}</span>
        </div>
        <div class="detail-pill">
          <span class="detail-label">{t($locale, 'stats.cpus')}</span>
          <span class="detail-value mono">{stats.system.cpus}</span>
        </div>
        <div class="detail-pill">
          <span class="detail-label">{t($locale, 'stats.totalMemory')}</span>
          <span class="detail-value mono">{formatBytes(stats.system.totalMemory)}</span>
        </div>
        <div class="detail-pill">
          <span class="detail-label">{t($locale, 'stats.freeMemory')}</span>
          <span class="detail-value mono">{formatBytes(stats.system.freeMemory)}</span>
        </div>
      </div>
    </div>
  {:else}
    <div class="empty-state">
      <Activity size={48} strokeWidth={1.5} class="empty-icon" />
      <div class="empty-text">{t($locale, 'stats.emptyHint')}</div>
    </div>
  {/if}
</div>

<style>
  .stats {
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
    animation: fadeIn 180ms var(--ease-out);
  }

  .stat-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: var(--space-4);
  }

  .stat-card {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .stat-header {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--text-tertiary);
  }

  .stat-header :global(svg) {
    flex-shrink: 0;
  }

  .stat-label {
    font-size: 12px;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .stat-value-pill {
    padding: var(--space-3) var(--space-4);
    background: var(--bg-float);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    box-shadow: var(--shadow-sm);
  }

  .stat-value-pill.error {
    background: var(--error-subtle);
    border-color: var(--error-base);
  }

  .stat-value {
    font-size: 24px;
    font-weight: 600;
    color: var(--text-primary);
    font-variant-numeric: tabular-nums;
  }

  .stat-value-pill.error .stat-value {
    color: var(--error-base);
  }

  .section {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .section-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--text-primary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .detail-grid {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .detail-pill {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: var(--space-2) var(--space-4);
    background: var(--bg-float);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    box-shadow: var(--shadow-sm);
  }

  .detail-label {
    font-size: 12px;
    color: var(--text-secondary);
  }

  .detail-value {
    font-size: 12px;
    font-weight: 500;
    color: var(--text-primary);
  }

  .empty-state {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    color: var(--text-tertiary);
    padding: var(--space-12) 0;
  }

  .empty-state :global(.empty-icon) {
    opacity: 0.3;
  }

  .empty-text {
    font-size: 13px;
  }
</style>
