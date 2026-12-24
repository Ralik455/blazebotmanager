<script>
  import { locale } from '../stores/locale';
  
  const flags = {
    en: '🇺🇸',
    ru: '🇷🇺',
    uk: '🇺🇦'
  };
  
  const names = {
    en: 'English',
    ru: 'Русский',
    uk: 'Українська'
  };
</script>

<button class="language-toggle" on:click={() => locale.toggle()} title={names[$locale]}>
  <span class="flag">{flags[$locale]}</span>
</button>

<style>
  .language-toggle {
    width: 48px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--bg-float);
    border: 1px solid var(--border-subtle);
    border-radius: 50%;
    cursor: pointer;
    transition: all var(--transition-base);
    box-shadow: var(--shadow-md);
  }

  .language-toggle:hover {
    border-color: var(--accent-base);
    transform: scale(1.05);
    box-shadow: var(--shadow-lg);
  }

  .flag {
    font-size: 24px;
    line-height: 1;
  }
</style>
