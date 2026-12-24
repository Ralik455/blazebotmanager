<script>
  import { locale } from '../stores/locale';
  import { tauriStore } from '../stores/tauri';
  import { Package, Eye, AlertCircle } from '@lucide/svelte';

  let activeMode = 'inventory';
  let selectedSlot = null;
  let isDragging = false;

  const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  // броня и левая рука, основной инвентарь, хотбар
  const rows = [[...range(5, 8), 45], range(9, 17), range(18, 26), range(27, 35), range(36, 44)];

  $: online = $tauriStore.status?.status === 'online';
  $: items = Object.fromEntries($tauriStore.inventory.map(item => [item.slot, item]));
  $: viewerPort = $tauriStore.viewerPort;

  function getItemIconUrl(itemName) {
    if (!itemName) return '';
    // Используем локальный путь к иконкам
    let cleanName = itemName.toLowerCase().replace(/\s+/g, '_');
    
    // Для анимированных предметов (compass, clock) берем первый кадр
    const animatedItems = ['compass', 'clock', 'recovery_compass'];
    if (animatedItems.includes(cleanName)) {
      cleanName = `${cleanName}_00`;
    }
    
    return `/node_modules/minecraft-assets/minecraft-assets/data/1.20.2/items/${cleanName}.png`;
  }

  function handleSlotClick(slot) {
    if (!items[slot]) return;
    
    if (selectedSlot === null) {
      // Начинаем перетаскивание
      selectedSlot = slot;
      isDragging = true;
    } else if (selectedSlot === slot) {
      // Отменяем выбор
      selectedSlot = null;
      isDragging = false;
    } else {
      // Перемещаем предмет
      moveItem(selectedSlot, slot);
      selectedSlot = null;
      isDragging = false;
    }
  }

  function handleSlotKeyDown(event, slot) {
    if (!items[slot]) return;
    
    if (event.key === 'q' || event.key === 'Q' || event.key === 'й' || event.key === 'Й') {
      // Выбросить предмет
      dropItem(slot);
    }
  }

  async function moveItem(fromSlot, toSlot) {
    try {
      await tauriStore.moveItem(fromSlot, toSlot);
    } catch (error) {
      console.error('Failed to move item:', error);
    }
  }

  async function dropItem(slot) {
    try {
      await tauriStore.dropItem(slot);
    } catch (error) {
      console.error('Failed to drop item:', error);
    }
  }

  // Глобальный обработчик для отмены выбора при клике вне слотов
  function handleGlobalClick(event) {
    if (!event.target.closest('.slot')) {
      selectedSlot = null;
      isDragging = false;
    }
  }
</script>

<div class="bot-control" on:click={handleGlobalClick}>
  <div class="content-wrapper">
    <div class="mode-selector">
      <button 
        class="mode-btn" 
        class:active={activeMode === 'inventory'}
        on:click={() => activeMode = 'inventory'}
      >
        <Package size={18} strokeWidth={2} />
        <span>{$locale === 'en' ? 'Inventory' : $locale === 'ru' ? 'Инвентарь' : 'Інвентар'}</span>
      </button>
      <button 
        class="mode-btn" 
        class:active={activeMode === '3d'}
        on:click={() => activeMode = '3d'}
      >
        <Eye size={18} strokeWidth={2} />
        <span>{$locale === 'en' ? '3D View' : $locale === 'ru' ? '3D Просмотр' : '3D Перегляд'}</span>
      </button>
    </div>

    {#if activeMode === 'inventory'}
      <div class="inventory-view">
        <div class="inventory-header">
          <h2 class="section-title">
            {$locale === 'en' ? 'Bot Inventory' : $locale === 'ru' ? 'Инвентарь бота' : 'Інвентар бота'}
          </h2>
        </div>

        <div class="viewer-container">
          {#if online}
            <div class="slots">
              {#each rows as row}
                <div class="slot-row">
                  {#each row as slot}
                    <div 
                      class="slot" 
                      class:selected={selectedSlot === slot}
                      class:has-item={items[slot]}
                      title={items[slot]?.displayName ?? ''}
                      tabindex={items[slot] ? 0 : -1}
                      on:click={() => handleSlotClick(slot)}
                      on:keydown={(e) => handleSlotKeyDown(e, slot)}
                    >
                      {#if items[slot]}
                        <img 
                          src={getItemIconUrl(items[slot].name)} 
                          alt={items[slot].displayName}
                          class="slot-icon"
                          on:error={(e) => e.target.style.display = 'none'}
                        />
                        <span class="slot-count">{items[slot].count}</span>
                      {/if}
                    </div>
                  {/each}
                </div>
              {/each}
            </div>
          {:else}
            <div class="loading-state">
              <AlertCircle size={48} strokeWidth={1.5} />
              <p class="loading-text">
                {$locale === 'en' ? 'Waiting for inventory viewer...' : 
                 $locale === 'ru' ? 'Ожидание загрузки инвентаря...' : 
                 'Очікування завантаження інвентаря...'}
              </p>
              <p class="loading-hint">
                {$locale === 'en' ? 'Make sure the bot is connected' : 
                 $locale === 'ru' ? 'Убедитесь что бот подключен' : 
                 'Переконайтесь що бот підключений'}
              </p>
            </div>
          {/if}
        </div>
      </div>
    {:else}
      <div class="viewer-3d">
        <div class="viewer-header">
          <h2 class="section-title">
            {$locale === 'en' ? '3D World View' : $locale === 'ru' ? '3D Просмотр мира' : '3D Перегляд світу'}
          </h2>
        </div>

        <div class="viewer-container">
          {#if viewerPort}
            <iframe 
              src="http://localhost:{viewerPort}" 
              class="viewer-iframe"
              title="3D Bot View"
            ></iframe>
          {:else}
            <div class="loading-state">
              <AlertCircle size={48} strokeWidth={1.5} />
              <p class="loading-text">
                {$locale === 'en' ? 'Waiting for 3D viewer...' : 
                 $locale === 'ru' ? 'Ожидание загрузки 3D просмотра...' : 
                 'Очікування завантаження 3D перегляду...'}
              </p>
              <p class="loading-hint">
                {$locale === 'en' ? 'Make sure the bot is connected and spawned in the world' : 
                 $locale === 'ru' ? 'Убедитесь что бот подключен и заспавнился в мире' : 
                 'Переконайтесь що бот підключений та заспавнився у світі'}
              </p>
            </div>
          {/if}
        </div>
      </div>
    {/if}
  </div>
</div>

<style>
  .bot-control {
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
    max-width: 1200px;
    width: 100%;
    animation: fadeIn 180ms var(--ease-out);
  }

  .mode-selector {
    display: flex;
    gap: var(--space-2);
    padding: var(--space-2);
    background: var(--bg-elevated);
    border-radius: var(--radius-lg);
    border: 1px solid var(--border-subtle);
  }

  .mode-btn {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-4);
    background: transparent;
    border: none;
    border-radius: var(--radius-md);
    color: var(--text-secondary);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: all var(--transition-base);
  }

  .mode-btn:hover {
    background: var(--bg-secondary);
    color: var(--text-primary);
  }

  .mode-btn.active {
    background: var(--accent-base);
    color: white;
  }

  .section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .inventory-view,
  .viewer-3d {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }

  .inventory-header,
  .viewer-header {
    padding: var(--space-4);
    background: var(--bg-elevated);
    border-radius: var(--radius-lg);
    border: 1px solid var(--border-subtle);
  }

  .viewer-container {
    padding: var(--space-4);
    background: var(--bg-elevated);
    border-radius: var(--radius-lg);
    border: 1px solid var(--border-subtle);
    min-height: 700px;
    height: calc(100vh - 300px);
  }

  .inventory-iframe,
  .viewer-iframe {
    width: 100%;
    height: 100%;
    border: none;
    border-radius: var(--radius-md);
    background: #000;
  }

  .loading-state {
    width: 100%;
    height: 100%;
    min-height: 500px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
    color: var(--text-tertiary);
    background: var(--bg-base);
    border-radius: var(--radius-md);
  }

  .loading-text {
    font-size: 15px;
    font-weight: 600;
    color: var(--text-secondary);
    margin: 0;
  }

  .loading-hint {
    font-size: 13px;
    color: var(--text-tertiary);
    margin: 0;
    text-align: center;
    max-width: 400px;
  }

  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .slots {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    max-width: 720px;
    margin: 0 auto;
  }

  .slot-row {
    display: grid;
    grid-template-columns: repeat(9, 1fr);
    gap: var(--space-2);
  }

  .slot {
    position: relative;
    aspect-ratio: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    padding: 4px;
    text-align: center;
    background: var(--bg-base);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-md);
    transition: all var(--transition-base);
    cursor: pointer;
    outline: none;
  }

  .slot.has-item {
    cursor: pointer;
  }

  .slot.has-item:hover {
    border-color: var(--accent-base);
    background: var(--bg-secondary);
    transform: scale(1.05);
  }

  .slot.has-item:focus {
    border-color: var(--accent-base);
    box-shadow: 0 0 0 2px var(--accent-base-alpha);
  }

  .slot.selected {
    border-color: var(--accent-base);
    background: var(--accent-base-alpha);
    box-shadow: 0 0 0 2px var(--accent-base);
    transform: scale(1.1);
  }

  .slot-icon {
    width: 100%;
    height: 100%;
    object-fit: contain;
    image-rendering: pixelated;
    pointer-events: none;
  }

  .slot-name {
    font-size: 10px;
    color: var(--text-primary);
  }

  .slot-count {
    position: absolute;
    right: 4px;
    bottom: 2px;
    font-size: 11px;
    font-weight: 700;
    color: var(--text-secondary);
  }
</style>
