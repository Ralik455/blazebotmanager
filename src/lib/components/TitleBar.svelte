<script>
  import { getCurrentWindow } from '@tauri-apps/api/window';
  import { Minus, Square, X } from '@lucide/svelte';

  const appWindow = getCurrentWindow();

  async function handleMouseDown(e) {
    // Don't drag if clicking on buttons
    if (e.buttons !== 1 || e.target.closest('.titlebar-button')) {
      return;
    }
    
    // Double-click to maximize, single click to drag
    if (e.detail === 2) {
      await appWindow.toggleMaximize();
    } else {
      await appWindow.startDragging();
    }
  }

  async function minimizeWindow() {
    await appWindow.minimize();
  }

  async function maximizeWindow() {
    await appWindow.toggleMaximize();
  }

  async function closeWindow() {
    await appWindow.close();
  }
</script>

<div class="titlebar" on:mousedown={handleMouseDown}>
  <div class="titlebar-left">
    <span class="app-title">BlazeBotManager</span>
  </div>

  <div class="titlebar-controls">
    <button class="titlebar-button minimize" on:click={minimizeWindow} aria-label="Minimize">
      <Minus size={16} strokeWidth={2} />
    </button>
    <button class="titlebar-button maximize" on:click={maximizeWindow} aria-label="Maximize">
      <Square size={14} strokeWidth={2} />
    </button>
    <button class="titlebar-button close" on:click={closeWindow} aria-label="Close">
      <X size={16} strokeWidth={2} />
    </button>
  </div>
</div>

<style>
  .titlebar {
    height: 36px;
    background: var(--bg-base);
    border-bottom: 1px solid var(--border-subtle);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 var(--space-2);
    user-select: none;
    flex-shrink: 0;
  }

  .titlebar-left {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    flex: 1;
    padding-left: var(--space-2);
  }

  .app-icon {
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
  }

  .app-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--text-primary);
    letter-spacing: -0.01em;
    pointer-events: none;
  }

  .titlebar-controls {
    display: flex;
    align-items: center;
    gap: 1px;
  }

  .titlebar-button {
    width: 46px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    color: var(--text-secondary);
    cursor: pointer;
    transition: background-color 100ms ease, color 100ms ease;
  }

  .titlebar-button:hover {
    background: rgba(255, 255, 255, 0.05);
    color: var(--text-primary);
  }

  .titlebar-button:active {
    background: rgba(255, 255, 255, 0.08);
  }

  .titlebar-button.close:hover {
    background: #e81123;
    color: white;
  }

  .titlebar-button.close:active {
    background: #c10e1f;
  }
</style>
