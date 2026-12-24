<script>
  import { Terminal, FileText, BarChart3, Settings, Puzzle, Wrench } from '@lucide/svelte';
  import { locale } from '../stores/locale';
  import { t } from '../i18n/translations';
  
  export let activeView;

  const menuItems = [
    { id: 'console', labelKey: 'nav.console', Icon: Terminal },
    { id: 'logs', labelKey: 'nav.logs', Icon: FileText },
    { id: 'stats', labelKey: 'nav.stats', Icon: BarChart3 },
    { id: 'plugins', labelKey: 'nav.plugins', Icon: Puzzle },
    { id: 'bot-settings', labelKey: 'nav.botSettings', Icon: Wrench },
    { id: 'settings', labelKey: 'nav.settings', Icon: Settings }
  ];

  $: activeIndex = menuItems.findIndex(item => item.id === activeView);
  $: indicatorOffset = activeIndex * 52; // 48px button + 4px gap (--space-1)
</script>

<aside class="hotbar">
  <nav class="nav" style="--indicator-offset: {indicatorOffset}px">
    {#each menuItems as item}
      <button
        class="nav-item"
        class:active={activeView === item.id}
        on:click={() => activeView = item.id}
        aria-label={t($locale, item.labelKey)}
        aria-current={activeView === item.id ? 'page' : undefined}
      >
        <svelte:component this={item.Icon} size={20} strokeWidth={2} />
      </button>
    {/each}
  </nav>
</aside>

<style>
  .hotbar {
    position: fixed;
    left: var(--space-6);
    top: 50%;
    transform: translateY(-50%);
    z-index: var(--z-sticky);
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .nav {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding: var(--space-2);
    background: var(--bg-float);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-pill);
    box-shadow: var(--shadow-lg);
  }

  .nav-item {
    position: relative;
    width: 48px;
    height: 48px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    line-height: 0;
    color: var(--text-tertiary);
    border-radius: 9999px;
    cursor: pointer;
    transition: color 140ms var(--ease-out);
    z-index: 1;
  }

  .nav-item:hover {
    color: var(--text-secondary);
  }

  .nav-item.active {
    color: var(--accent-base);
  }

  .nav-item :global(svg) {
    display: block;
    flex-shrink: 0;
    transition: transform 140ms var(--ease-out);
  }

  .nav-item:hover :global(svg) {
    transform: scale(1.05);
  }

  .nav-item.active :global(svg) {
    transform: scale(1.1);
  }

  /* Плавный переезжающий индикатор */
  .nav::before {
    content: '';
    position: absolute;
    left: var(--space-2);
    top: calc(var(--space-2) + var(--indicator-offset, 0px));
    width: 48px;
    height: 48px;
    background: var(--accent-subtle);
    border-radius: 50%;
    transition: top 240ms var(--ease-in-out);
    z-index: 0;
    pointer-events: none;
  }
</style>
