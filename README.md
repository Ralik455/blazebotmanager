# BlazeBotManager

Modern Minecraft bot manager built with Tauri + Svelte.

## Features

✨ **Bot Management**
- Start/Stop Minecraft bot
- Real-time console with command support
- Comprehensive logging system
- Live statistics monitoring

🎮 **Bot Features**
- Multiple plugin support (AI Chat, Math Solver, Clan Commands)
- Customizable commands with cooldowns
- Auto-login support
- Clan promotion system

🔧 **System**
- Auto-update system (checks GitHub releases)
- Node.js installer integration
- Beautiful dark/light themes
- Multi-language support (EN/RU/UK)

## Tech Stack

- **Frontend**: Svelte 5 + Vite
- **Backend**: Rust + Tauri 2
- **Bot**: Node.js + Mineflayer

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run tauri:dev

# Build for production
npm run tauri:build
```

## Requirements

- Node.js 20 LTS or 22 LTS
- Rust 1.70+

## License

MIT
