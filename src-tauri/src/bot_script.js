import mineflayer from 'mineflayer';
import fs from 'fs';
import os from 'os';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.join(__dirname, 'config.json');
const pluginsPath = path.join(__dirname, 'plugins.json');
const VIEWER_PORT = 3007;

let config = {};
let plugins = [];
let currentBot = null;

try {
  config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
} catch (error) {
  console.log('SYSTEM:ERROR:Failed to load config');
  process.exit(1);
}

// Перечитываем плагины на лету, чтобы не перезапускать бота после изменения настроек
function loadPlugins() {
  try {
    plugins = JSON.parse(fs.readFileSync(pluginsPath, 'utf-8'));
  } catch {
    // файл в этот момент может записываться: оставляем прошлую версию
  }
}
loadPlugins();

const getPlugin = (id) => plugins.find((p) => p.id === id && p.enabled);
const pick = (value, fallback = '') =>
  typeof value === 'string' ? value : value?.ru || value?.en || value?.uk || fallback;

const startedAt = Date.now();
const counters = { commands: 0, errors: 0, chat: 0 };
const cooldowns = new Map();
const mathSolverState = { currentAnswer: null, timer: null };

function reportError(message) {
  counters.errors++;
  console.log(`SYSTEM:ERROR:${String(message).replace(/\r?\n/g, ' ')}`);
}

const emit = (type, data) => console.log(`EVENT:${type}:${JSON.stringify(data)}`);

async function handleMoveItem(bot, fromSlot, toSlot) {
  try {
    const fromItem = bot.inventory.slots[fromSlot];
    const toItem = bot.inventory.slots[toSlot];
    
    if (!fromItem) {
      console.log(`SYSTEM:ERROR:No item in slot ${fromSlot}`);
      return;
    }
    
    // Используем clickWindow для перемещения
    await bot.clickWindow(fromSlot, 0, 0); // Поднять предмет
    await bot.clickWindow(toSlot, 0, 0);   // Положить предмет
    
    console.log(`SYSTEM:INFO:Moved item from ${fromSlot} to ${toSlot}`);
    
    // Обновляем инвентарь
    setTimeout(() => sendInventory(bot), 100);
  } catch (error) {
    console.log(`SYSTEM:ERROR:Failed to move item: ${error.message}`);
  }
}

async function handleDropItem(bot, slot) {
  try {
    const item = bot.inventory.slots[slot];
    
    if (!item) {
      console.log(`SYSTEM:ERROR:No item in slot ${slot}`);
      return;
    }
    
    // Выбрасываем весь стак (mode=1 - drop whole stack)
    await bot.clickWindow(slot, 1, 0);
    
    console.log(`SYSTEM:INFO:Dropped item from slot ${slot}`);
    
    // Обновляем инвентарь
    setTimeout(() => sendInventory(bot), 100);
  } catch (error) {
    console.log(`SYSTEM:ERROR:Failed to drop item: ${error.message}`);
  }
}

// Один обработчик stdin на весь процесс, иначе после реконнектов команды дублируются
process.stdin.on('data', (data) => {
  for (const line of data.toString().split('\n')) {
    const command = line.trim();
    if (!command || !currentBot?.entity) continue;
    
    // Обработка специальных команд
    if (command.startsWith('MOVE_ITEM ')) {
      const [_, fromSlot, toSlot] = command.split(' ');
      handleMoveItem(currentBot, parseInt(fromSlot), parseInt(toSlot));
    } else if (command.startsWith('DROP_ITEM ')) {
      const [_, slot] = command.split(' ');
      handleDropItem(currentBot, parseInt(slot));
    } else {
      counters.commands++;
      currentBot.chat(command);
    }
  }
});

function formatUptime(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m ${s % 60}s`;
}

function sendStats() {
  const mb = (bytes) => Math.round(bytes / 1024 / 1024);
  const memory = process.memoryUsage();
  emit('STATS', {
    uptimeFormatted: formatUptime(Date.now() - startedAt),
    commandCount: counters.commands,
    errorCount: counters.errors,
    chatMessageCount: counters.chat,
    memory: { used: mb(memory.heapUsed), total: mb(memory.heapTotal), external: mb(memory.external) },
    system: {
      platform: os.platform(),
      arch: os.arch(),
      cpus: os.cpus().length,
      totalMemory: mb(os.totalmem()),
      freeMemory: mb(os.freemem()),
    },
  });
}

function sendInventory(bot) {
  if (!bot.inventory) return;
  emit('INVENTORY', bot.inventory.slots.filter(Boolean).map((item) => ({
    slot: item.slot,
    name: item.name,
    displayName: item.displayName,
    count: item.count,
  })));
}

async function startViewer(bot) {
  try {
    const { default: viewer } = await import('prismarine-viewer');
    if (bot !== currentBot) return;
    viewer.mineflayer(bot, { port: VIEWER_PORT, firstPerson: false });
    emit('VIEWER', VIEWER_PORT);
  } catch (error) {
    reportError(`3D просмотр недоступен: ${error.message}`);
  }
}

function createBot() {
  console.log('SYSTEM:CONNECTING');

  const bot = mineflayer.createBot({
    host: config.host,
    port: config.port,
    username: config.username,
    version: config.version,
    auth: config.auth === 'microsoft' ? 'microsoft' : 'offline',
  });
  currentBot = bot;

  let tick = null;
  let spawnedAt = 0;
  let lastPromo = 0;
  let promoIndex = 0;
  let lastAuth = 0;

  bot.once('spawn', () => {
    console.log('SYSTEM:CONNECTED');
    spawnedAt = lastPromo = Date.now();
    startViewer(bot);

    tick = setInterval(() => {
      loadPlugins();
      sendStats();
      sendInventory(bot);

      const promo = getPlugin('clan-promo');
      if (!promo) return;
      const messages = (promo.config.messages || []).map((m) => pick(m).trim()).filter(Boolean);
      const interval = Math.max(Number(promo.config.interval) || 300, 30) * 1000;
      if (messages.length && Date.now() - lastPromo >= interval) {
        lastPromo = Date.now();
        const text = messages[promoIndex++ % messages.length];
        bot.chat(promo.config.chatType === 'global' ? text : `/cc ${text}`);
      }
    }, 2000);

    // Встроенный автологин используется, только если плагин авторизации выключен
    setTimeout(() => {
      if (bot !== currentBot) return;
      const auth = getPlugin('auth');
      if (auth && config.password) {
        if (!lastAuth) {
          lastAuth = Date.now();
          bot.chat(fillPassword(auth.config.loginCommand));
        }
      } else if (config.autoLogin && config.password) {
        bot.chat(fillPassword(config.loginCommand));
      }
      if (config.modeCommand) setTimeout(() => bot.chat(config.modeCommand), 1500);
    }, 2000);
  });

  // Отвечаем на просьбу сервера зарегистрироваться или войти
  function handleAuth(text) {
    const auth = getPlugin('auth');
    if (!auth || !config.password) return;
    // Только сразу после входа, чтобы игроки потом не могли вызывать это из чата
    if (spawnedAt && Date.now() - spawnedAt > 60000) return;
    if (Date.now() - lastAuth < 3000) return;

    if (/\/reg(ister)?\b/i.test(text) && auth.config.autoRegister) {
      lastAuth = Date.now();
      bot.chat(fillPassword(auth.config.registerCommand));
    } else if (/\/(login|l)(\s|$)/i.test(text)) {
      lastAuth = Date.now();
      bot.chat(fillPassword(auth.config.loginCommand));
    }
  }

  bot.on('message', (message) => {
    const plainText = message.toString();
    counters.chat++;
    console.log(`CHAT_ANSI:${message.toAnsi().replace(/\r?\n/g, ' ')}`);
    handleAuth(plainText);
    handlePlugins(bot, plainText.replace(/§./g, ''));
  });

  bot.on('error', (error) => reportError(error.message));

  bot.on('kicked', (reason) => {
    console.log(`SYSTEM:KICKED:${JSON.stringify(reason)}`);
  });

  bot.once('end', () => {
    clearInterval(tick);
    clearTimeout(mathSolverState.timer);
    mathSolverState.timer = null;
    bot.viewer?.close();
    console.log('SYSTEM:DISCONNECTED');
    setTimeout(createBot, 15000);
  });
}

function fillPassword(template = '') {
  return decodeBraces(template).replaceAll('{password}', config.password);
}

// Разбирает строку чата вида "... Ник: <префикс> команда аргументы"
function parseCommand(text) {
  const prefix = escapeRegex(config.commandPrefix || '@бот');
  const match = text.match(new RegExp(`(^|[:»>]\\s*)${prefix}\\s*(\\S+)(?:\\s+(.*))?$`, 'i'));
  if (!match) return null;
  const before = text.slice(0, match.index);
  const names = before.match(/[A-Za-z0-9_]{3,16}/g);
  return {
    sender: names ? names[names.length - 1] : 'игрок',
    name: match[2].toLowerCase(),
    args: (match[3] || '').trim(),
  };
}

function onCooldown(key, seconds) {
  if (Date.now() - (cooldowns.get(key) || 0) < seconds * 1000) return true;
  cooldowns.set(key, Date.now());
  return false;
}

async function say(bot, text) {
  const lines = splitMessage(String(text).replace(/\s+/g, ' ').trim(), 100).filter(Boolean);
  for (const [i, line] of lines.slice(0, 10).entries()) {
    if (bot !== currentBot) return;
    if (i) await sleep(500);
    bot.chat(`/cc ${line}`);
  }
}

async function handlePlugins(bot, text) {
  try {
    const math = getPlugin('math-solver');
    if (math) handleMathSolver(bot, text, math);

    const command = parseCommand(text);
    if (!command || command.sender === bot.username) return;

    if (command.name === 'ии') {
      const ai = getPlugin('ai-chat');
      if (ai && command.args) await handleAIChat(bot, ai.config, command);
      return;
    }

    const clan = getPlugin('clan-commands');
    const found = clan?.config.commands?.find((c) => c.name.toLowerCase() === command.name);
    if (!found || onCooldown(`cmd:${command.name}`, Number(clan.config.cooldown) || 3)) return;
    counters.commands++;
    await say(bot, runCommand(found.response, command));
  } catch (error) {
    reportError(`Plugin: ${error.message}`);
  }
}

// Ответ команды: либо шаблон с {sender}, {args}, {random:1-6}, либо JS-код с return
function runCommand(response, { sender, args }) {
  if (/\breturn\b/.test(response)) {
    const sandbox = { sender, args, random: (a, b) => Math.floor(Math.random() * (b - a + 1)) + a };
    return vm.runInNewContext(`(() => {${response}\n})()`, sandbox, { timeout: 500 }) ?? '';
  }
  return response
    .replace(/\{random:(\d+)-(\d+)\}/g, (_, a, b) => Math.floor(Math.random() * (b - a + 1)) + Number(a))
    .replaceAll('{sender}', () => sender)
    .replaceAll('{args}', () => args);
}

async function handleAIChat(bot, pluginConfig, { sender, args }) {
  if (onCooldown('ai-chat', Number(pluginConfig.cooldown) || 5)) return;
  counters.commands++;
  bot.chat(`/cc ${pick(pluginConfig.thinkingMessage, 'Думаю...')}`);
  try {
    const response = await callAI(pluginConfig, args);
    const template = decodeBraces(pick(pluginConfig.responsePrefix, '[ИИ] {ai_response}'));
    await say(bot, template
      .replace('{query}', () => args)
      .replace('{sender}', () => sender)
      .replace('{ai_response}', () => response));
  } catch (error) {
    counters.errors++;
    const template = decodeBraces(pick(pluginConfig.errorMessage, 'Ошибка: {error}'));
    await say(bot, template.replace('{error}', () => error.message));
  }
}

// Вызов AI API
async function callAI(config, query) {
  const apiKey = config.apiKey;
  if (!apiKey) {
    throw new Error('API ключ не установлен');
  }

  let apiUrl;
  let headers = {
    'Content-Type': 'application/json',
  };
  let body = {
    model: config.model,
    messages: [
      { role: 'system', content: config.systemPrompt || 'You are a helpful assistant.' },
      { role: 'user', content: query }
    ],
    max_tokens: config.maxTokens || 500,
  };

  // Настройка URL и headers в зависимости от провайдера
  switch (config.provider) {
    case 'openrouter':
      apiUrl = 'https://openrouter.ai/api/v1/chat/completions';
      headers['Authorization'] = `Bearer ${apiKey}`;
      headers['HTTP-Referer'] = 'https://github.com/minecraft-bot';
      break;
    
    case 'openai':
      apiUrl = 'https://api.openai.com/v1/chat/completions';
      headers['Authorization'] = `Bearer ${apiKey}`;
      break;
    
    case 'anthropic':
      apiUrl = 'https://api.anthropic.com/v1/messages';
      headers['x-api-key'] = apiKey;
      headers['anthropic-version'] = '2023-06-01';
      // Anthropic использует другой формат
      body = {
        model: config.model,
        max_tokens: config.maxTokens || 500,
        messages: [{ role: 'user', content: query }],
        system: config.systemPrompt || 'You are a helpful assistant.'
      };
      break;
    
    case 'gemini':
      // Google Gemini API
      apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${config.model}:generateContent?key=${apiKey}`;
      body = {
        contents: [{ parts: [{ text: query }] }],
        generationConfig: {
          maxOutputTokens: config.maxTokens || 500,
        }
      };
      delete headers['Authorization'];
      break;
    
    case 'custom':
      apiUrl = config.customApiUrl;
      if (!apiUrl) {
        throw new Error('Custom API URL не установлен');
      }
      headers['Authorization'] = `Bearer ${apiKey}`;
      break;
    
    default:
      throw new Error(`Неизвестный провайдер: ${config.provider}`);
  }

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API error: ${response.status} ${errorText}`);
  }

  const data = await response.json();

  // Извлекаем ответ в зависимости от провайдера
  if (config.provider === 'anthropic') {
    return data.content[0].text;
  } else if (config.provider === 'gemini') {
    return data.candidates[0].content.parts[0].text;
  } else {
    return data.choices[0].message.content;
  }
}

// Утилиты
function decodeBraces(str) {
  return str.replaceAll('&#123;', '{').replaceAll('&#125;', '}');
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function splitMessage(text, maxLength) {
  const lines = [];
  let current = '';
  
  const words = text.split(' ');
  for (const word of words) {
    if ((current + ' ' + word).length > maxLength) {
      if (current) lines.push(current.trim());
      current = word;
    } else {
      current += (current ? ' ' : '') + word;
    }
  }
  
  if (current) lines.push(current.trim());
  return lines;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Math Solver плагин
function handleMathSolver(bot, text, plugin) {
  const pluginConfig = plugin.config;
  
  // Удаляем цветовые коды из текста
  const cleanText = text.replace(/§./g, '');
  
  // Используем настраиваемый шаблон для обнаружения примера
  const triggerPattern = pluginConfig.triggerPattern || 'Chat Game » Решите пример: (.*?)\\. Ответ';
  const winnerPattern = pluginConfig.winnerPattern || 'Chat Game » Победил игрок';
  
  try {
    const mathRegex = new RegExp(triggerPattern, 'i');
    const mathMatch = cleanText.match(mathRegex);
    
    if (mathMatch && mathMatch[1]) {
      try {
        // Извлекаем математическое выражение
        const expr = mathMatch[1].replace(/[^0-9+\-*/().\s]/g, '');
        
        // Вычисляем результат (безопасно с помощью Function)
        const result = evaluateMath(expr);
        
        if (result !== null && !isNaN(result) && isFinite(result)) {
          mathSolverState.currentAnswer = result;
          
          // Отменяем предыдущий таймер если есть
          if (mathSolverState.timer) {
            clearTimeout(mathSolverState.timer);
          }
          
          console.log(`SYSTEM:INFO:Math Solver: Обнаружен пример ${expr} = ${result}. Задержка ${pluginConfig.delay}с`);
          
          // Ждем заданную задержку перед отправкой ответа
          mathSolverState.timer = setTimeout(() => {
            if (mathSolverState.currentAnswer !== null) {
              bot.chat(String(result));
              console.log(`SYSTEM:INFO:Math Solver: Отправлен ответ ${result}`);
              mathSolverState.currentAnswer = null;
            }
            mathSolverState.timer = null;
          }, (pluginConfig.delay || 5) * 1000);
        }
      } catch (error) {
        console.log(`SYSTEM:ERROR:Math Solver: Ошибка вычисления: ${error.message}`);
      }
    }
  } catch (error) {
    console.log(`SYSTEM:ERROR:Math Solver: Ошибка регулярного выражения: ${error.message}`);
  }
  
  // Проверяем, ответил ли кто-то другой (используем настраиваемый шаблон)
  try {
    const winnerRegex = new RegExp(winnerPattern, 'i');
    if (winnerRegex.test(cleanText)) {
      if (mathSolverState.timer) {
        clearTimeout(mathSolverState.timer);
        mathSolverState.timer = null;
        mathSolverState.currentAnswer = null;
        console.log(`SYSTEM:INFO:Math Solver: Кто-то уже ответил, отменяю отправку`);
      }
    }
  } catch (error) {
    console.log(`SYSTEM:ERROR:Math Solver: Ошибка шаблона победителя: ${error.message}`);
  }
}

// Безопасное вычисление математического выражения
function evaluateMath(expr) {
  try {
    // Удаляем все кроме цифр и операторов
    const sanitized = expr.replace(/[^0-9+\-*/(). ]/g, '');
    
    // Проверяем что нет опасных символов
    if (/[a-zA-Z_$]/.test(sanitized)) {
      return null;
    }
    
    // Используем Function вместо eval для большей безопасности
    const result = Function(`'use strict'; return (${sanitized})`)();
    
    return result;
  } catch {
    return null;
  }
}

createBot();
