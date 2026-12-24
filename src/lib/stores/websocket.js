import { writable } from 'svelte/store';

function createWebSocketStore() {
  const { subscribe, set, update } = writable({
    connected: false,
    error: null,
    socket: null
  });

  let socket = null;
  let reconnectTimer = null;
  const RECONNECT_DELAY = 3000;

  function connect(url = 'ws://localhost:3000') {
    if (socket && socket.readyState === WebSocket.OPEN) {
      console.log('WebSocket already connected');
      return;
    }

    try {
      socket = new WebSocket(url);

      socket.onopen = () => {
        console.log('WebSocket connected');
        update(state => ({
          ...state,
          connected: true,
          error: null,
          socket
        }));
      };

      socket.onclose = () => {
        console.log('WebSocket disconnected');
        update(state => ({
          ...state,
          connected: false,
          socket: null
        }));

        // Auto-reconnect
        reconnectTimer = setTimeout(() => connect(url), RECONNECT_DELAY);
      };

      socket.onerror = (error) => {
        console.error('WebSocket error:', error);
        update(state => ({
          ...state,
          error: 'WebSocket connection error'
        }));
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          // Dispatch custom event for components to listen to
          window.dispatchEvent(new CustomEvent('ws-message', { detail: data }));
        } catch (err) {
          console.error('Error parsing WebSocket message:', err);
        }
      };
    } catch (err) {
      console.error('Failed to create WebSocket:', err);
      update(state => ({
        ...state,
        error: err.message
      }));
    }
  }

  function disconnect() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }

    if (socket) {
      socket.close();
      socket = null;
    }

    set({
      connected: false,
      error: null,
      socket: null
    });
  }

  function send(data) {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(data));
      return true;
    } else {
      console.error('WebSocket is not connected');
      return false;
    }
  }

  return {
    subscribe,
    connect,
    disconnect,
    send
  };
}

export const wsStore = createWebSocketStore();
