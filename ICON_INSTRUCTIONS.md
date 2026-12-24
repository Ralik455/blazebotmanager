# Инструкция по генерации иконок

## SVG иконка находится в:
`src-tauri/icons/icon.svg`

## Для генерации PNG иконок используй один из способов:

### Вариант 1: Online конвертер
1. Открой https://cloudconvert.com/svg-to-png
2. Загрузи `icon.svg`
3. Создай размеры: 32x32, 128x128, 256x256, 512x512
4. Сохрани в `src-tauri/icons/`

### Вариант 2: Tauri CLI (автоматически)
```bash
npm run tauri icon src-tauri/icons/icon.svg
```

Эта команда автоматически создаст все нужные размеры для Windows, macOS и Linux.

### Вариант 3: ImageMagick (если установлен)
```bash
magick convert -background none src-tauri/icons/icon.svg -resize 32x32 src-tauri/icons/32x32.png
magick convert -background none src-tauri/icons/icon.svg -resize 128x128 src-tauri/icons/128x128.png
magick convert -background none src-tauri/icons/icon.svg -resize 256x256 src-tauri/icons/128x128@2x.png
magick convert -background none src-tauri/icons/icon.svg -resize 512x512 src-tauri/icons/icon.png
```

## После генерации:
Перезапусти dev-сервер:
```bash
npm run tauri:dev
```

## Название приложения обновлено на:
**BlazeBotManager**
