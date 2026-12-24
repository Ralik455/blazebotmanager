import { writable, derived } from 'svelte/store';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';

function createTauriStore() {
  const { subscribe, update } = writable({
    connected: false,
    status: { status: 'offline', message: null },
    logs: [],
    config: null,
    botPath: '',
    stats: null,
    inventory: [],
    viewerPort: null
  });

  let initialized = false;

  async function initialize() {
    if (initialized) return;
    initialized = true;

    try {
      // Получаем начальные данные
      const config = await invoke('get_bot_config');
      const botPath = await invoke('get_bot_path');
      
      update(state => ({
        ...state,
        connected: true,
        config,
        botPath
      }));

      // Подписываемся на события от Rust
      await listen('bot:status', (event) => {
        update(state => ({
          ...state,
          status: event.payload,
          // после отключения старые инвентарь и 3D-сервер недействительны
          ...(event.payload.status === 'online' ? {} : { inventory: [], viewerPort: null })
        }));
      });

      await listen('bot:stats', (event) => {
        update(state => ({ ...state, stats: event.payload }));
      });

      await listen('bot:inventory', (event) => {
        update(state => ({ ...state, inventory: event.payload }));
      });

      await listen('bot:viewer', (event) => {
        update(state => ({ ...state, viewerPort: event.payload }));
      });

      await listen('bot:log', (event) => {
        update(state => ({
          ...state,
          logs: [...state.logs, event.payload].slice(-500) // Храним последние 500
        }));
      });

    } catch (error) {
      console.error('Failed to initialize Tauri store:', error);
      update(state => ({
        ...state,
        connected: false
      }));
    }
  }

  async function startBot() {
    try {
      await invoke('start_bot');
    } catch (error) {
      console.error('Failed to start bot:', error);
    }
  }

  async function stopBot() {
    try {
      await invoke('stop_bot');
    } catch (error) {
      console.error('Failed to stop bot:', error);
    }
  }

  async function updateConfig(config) {
    try {
      await invoke('update_bot_config', { config });
      update(state => ({
        ...state,
        config
      }));
    } catch (error) {
      console.error('Failed to update config:', error);
      throw error;
    }
  }

  async function sendCommand(command) {
    try {
      await invoke('send_command', { command });
    } catch (error) {
      console.error('Failed to send command:', error);
    }
  }

  async function moveItem(fromSlot, toSlot) {
    try {
      await invoke('move_item', { fromSlot, toSlot });
    } catch (error) {
      console.error('Failed to move item:', error);
      throw error;
    }
  }

  async function dropItem(slot) {
    try {
      await invoke('drop_item', { slot });
    } catch (error) {
      console.error('Failed to drop item:', error);
      throw error;
    }
  }

  async function getConfig() {
    try {
      return await invoke('get_bot_config');
    } catch (error) {
      console.error('Failed to get config:', error);
      return null;
    }
  }

  function clearLogs() {
    update(state => ({ ...state, logs: [] }));
  }

  // Инициализируем при создании store
  initialize();

  return {
    subscribe,
    startBot,
    stopBot,
    updateConfig,
    sendCommand,
    getConfig,
    clearLogs,
    moveItem,
    dropItem
  };
}

export const tauriStore = createTauriStore();
