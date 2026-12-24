<script>
  import { onMount } from 'svelte';
  import { themeStore } from './lib/stores/theme';
  
  import TitleBar from './lib/components/TitleBar.svelte';
  import Sidebar from './lib/components/Sidebar.svelte';
  import Header from './lib/components/Header.svelte';
  import Console from './lib/components/Console.svelte';
  import Logs from './lib/components/Logs.svelte';
  import Stats from './lib/components/Stats.svelte';
  import Plugins from './lib/components/Plugins.svelte';
  import BotSettings from './lib/components/BotSettings.svelte';
  import AppSettings from './lib/components/AppSettings.svelte';
  import UpdateChecker from './lib/components/UpdateChecker.svelte';
  import NodeJsChecker from './lib/components/NodeJsChecker.svelte';

  let activeView = 'bot-settings';
</script>

<div class="app" data-theme={$themeStore}>
  <NodeJsChecker />
  <UpdateChecker />
  
  <TitleBar />
  
  <div class="app-content">
    <Sidebar bind:activeView />
    
    <main class="main">
      <Header {activeView} />
      
      <div class="content">
        {#if activeView === 'console'}
          <Console />
        {:else if activeView === 'logs'}
          <Logs />
        {:else if activeView === 'stats'}
          <Stats />
        {:else if activeView === 'plugins'}
          <Plugins />
        {:else if activeView === 'bot-settings'}
          <BotSettings />
        {:else if activeView === 'settings'}
          <AppSettings />
        {/if}
      </div>
    </main>
  </div>
</div>

<style>
  @import './lib/styles/global.css';

  .app {
    display: flex;
    flex-direction: column;
    width: 100vw;
    height: 100vh;
    background: var(--bg-base);
    color: var(--text-primary);
  }

  .app-content {
    display: flex;
    flex: 1;
    min-height: 0;
  }

  .main {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
  }

  .content {
    flex: 1;
    padding: var(--space-6);
    overflow: auto;
    min-height: 0;
  }

  /* Adjust content padding to avoid hotbar overlap */
  @media (min-width: 768px) {
    .content {
      padding-left: calc(var(--space-6) * 2 + 64px);
    }
  }
</style>
