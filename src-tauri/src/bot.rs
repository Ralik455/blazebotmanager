use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::process::{Child, Command, Stdio};
use std::sync::{Arc, Mutex};
use std::io::{BufRead, BufReader, Write};
use tauri::Emitter;

fn escape_html(text: &str) -> String {
    text.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

// Конвертация ANSI escape кодов в HTML
fn parse_ansi_to_html(ansi: &str) -> String {
    let mut html = String::new();
    let mut current_color = String::from("#FFFFFF");
    let mut in_bold = false;
    let mut in_italic = false;
    let mut in_underline = false;
    
    let parts: Vec<&str> = ansi.split('\x1b').collect();
    
    for (index, part) in parts.into_iter().enumerate() {
        if part.is_empty() {
            continue;
        }
        
        // Первый фрагмент стоит до первого ESC, это всегда обычный текст
        if index > 0 && part.starts_with('[') {
            // ANSI escape sequence
            if let Some(text_start) = part.find('m') {
                let codes = &part[1..text_start];
                let text = &part[text_start + 1..];
                
                // Парсим ANSI коды
                let mut iter = codes.split(';');
                while let Some(code) = iter.next() {
                    match code {
                        // 24-битный цвет: 38;2;R;G;B
                        "38" => {
                            if iter.next() == Some("2") {
                                let mut channel = || iter.next().and_then(|v| v.parse::<u8>().ok()).unwrap_or(255);
                                let (r, g, b) = (channel(), channel(), channel());
                                current_color = format!("#{:02X}{:02X}{:02X}", r, g, b);
                            }
                        },
                        "0" => { // Reset
                            current_color = "#FFFFFF".into();
                            in_bold = false;
                            in_italic = false;
                            in_underline = false;
                        },
                        "1" => in_bold = true,
                        "3" => in_italic = true,
                        "4" => in_underline = true,
                        "30" => current_color = "#000000".into(),
                        "31" => current_color = "#AA0000".into(),
                        "32" => current_color = "#00AA00".into(),
                        "33" => current_color = "#FFAA00".into(),
                        "34" => current_color = "#0000AA".into(),
                        "35" => current_color = "#AA00AA".into(),
                        "36" => current_color = "#00AAAA".into(),
                        "37" => current_color = "#AAAAAA".into(),
                        "90" => current_color = "#555555".into(),
                        "91" => current_color = "#FF5555".into(),
                        "92" => current_color = "#55FF55".into(),
                        "93" => current_color = "#FFFF55".into(),
                        "94" => current_color = "#5555FF".into(),
                        "95" => current_color = "#FF55FF".into(),
                        "96" => current_color = "#55FFFF".into(),
                        "97" => current_color = "#FFFFFF".into(),
                        _ => {}
                    }
                }
                
                if !text.is_empty() {
                    html.push_str(&format!(r#"<span style="color: {};">"#, current_color));
                    let mut styled = escape_html(text);
                    if in_bold { styled = format!("<b>{}</b>", styled); }
                    if in_italic { styled = format!("<i>{}</i>", styled); }
                    if in_underline { styled = format!("<u>{}</u>", styled); }
                    html.push_str(&styled);
                    html.push_str("</span>");
                }
            }
        } else {
            // Plain text
            html.push_str(&format!(r#"<span style="color: {};">{}</span>"#, current_color, escape_html(part)));
        }
    }
    
    html
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BotConfig {
    pub host: String,
    pub port: u16,
    pub username: String,
    pub password: String,
    pub version: String,
    pub auth: String,
    #[serde(rename = "autoLogin")]
    pub auto_login: bool,
    #[serde(rename = "loginCommand")]
    pub login_command: String,
    #[serde(rename = "modeCommand")]
    pub mode_command: String,
    #[serde(rename = "commandPrefix", default = "default_command_prefix")]
    pub command_prefix: String,
}

fn default_command_prefix() -> String {
    "@бот".to_string()
}

impl Default for BotConfig {
    fn default() -> Self {
        Self {
            host: "localhost".to_string(),
            port: 25565,
            username: "Bot".to_string(),
            password: String::new(),
            version: "1.20.1".to_string(),
            auth: "offline".to_string(),
            auto_login: false,
            login_command: String::new(),
            mode_command: String::new(),
            command_prefix: default_command_prefix(),
        }
    }
}

#[derive(Debug, Clone, Serialize)]
pub struct BotStatus {
    pub status: String,
    pub message: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct LogEntry {
    pub id: String,
    pub timestamp: u64,
    pub level: String,
    pub source: String,
    pub message: String,
    pub formatted_html: Option<String>, // HTML с цветами
}

pub struct BotProcess {
    child: Child,
    stdin: Option<std::process::ChildStdin>,
}

pub struct BotManager {
    process: Arc<Mutex<Option<BotProcess>>>,
    config: Arc<Mutex<BotConfig>>,
    bot_path: String,
}

impl BotManager {
    pub fn new() -> Self {
        let bot_path = Self::get_bot_data_path();
        
        // Создаём файлы бота
        Self::ensure_bot_files(&bot_path);
        
        // Устанавливаем зависимости если нужно
        Self::ensure_dependencies(&bot_path);

        let config = Self::load_config(&bot_path).unwrap_or_default();

        Self {
            process: Arc::new(Mutex::new(None)),
            config: Arc::new(Mutex::new(config)),
            bot_path,
        }
    }

    fn get_bot_data_path() -> String {
        let home = std::env::var("APPDATA")
            .or_else(|_| std::env::var("HOME"))
            .or_else(|_| std::env::var("USERPROFILE"))
            .unwrap_or_else(|_| ".".to_string());

        let path = std::path::Path::new(&home).join("MCBotManager").join("bot");
        std::fs::create_dir_all(&path).ok();
        path.to_string_lossy().to_string()
    }

    fn ensure_bot_files(bot_path: &str) {
        let package_json_path = std::path::Path::new(bot_path).join("package.json");
        
            let package_json = r#"{
  "name": "mc-bot-instance",
  "version": "1.0.0",
  "type": "module",
  "dependencies": {
    "mineflayer": "^4.39.1"
  },
  "optionalDependencies": {
    "prismarine-viewer": "^1.33.0",
    "canvas": "^3.2.0"
  }
}"#;
        if std::fs::read_to_string(&package_json_path).ok().as_deref() != Some(package_json) {
            std::fs::write(&package_json_path, package_json).ok();
            // список зависимостей изменился: нужна повторная установка
            std::fs::remove_file(std::path::Path::new(bot_path).join(".deps-installed")).ok();
        }

        let bot_script_path = std::path::Path::new(bot_path).join("bot.js");
        // Перезаписываем всегда, чтобы обновления скрипта доходили до пользователя
        std::fs::write(bot_script_path, include_str!("bot_script.js")).ok();

        let config_path = std::path::Path::new(bot_path).join("config.json");
        if !config_path.exists() {
            let default_config = serde_json::to_string_pretty(&BotConfig::default()).unwrap();
            std::fs::write(config_path, default_config).ok();
        }

        let plugins_path = std::path::Path::new(bot_path).join("plugins.json");
        if !plugins_path.exists() {
            std::fs::write(plugins_path, "[]").ok();
        }
    }

    fn ensure_dependencies(bot_path: &str) {
        let node_modules_path = std::path::Path::new(bot_path).join("node_modules");
        let mineflayer_path = node_modules_path.join("mineflayer");
        
        // Проверяем, установлен ли mineflayer
        let marker_path = std::path::Path::new(bot_path).join(".deps-installed");

        if !mineflayer_path.exists() || !marker_path.exists() {
            // Запускаем npm install и ЖДЁМ завершения
            let output = Command::new(if cfg!(windows) { "npm.cmd" } else { "npm" })
                .arg("install")
                .arg("--silent")
                .current_dir(bot_path)
                .output();
                
            if let Ok(result) = output {
                if result.status.success() {
                    std::fs::write(&marker_path, "").ok();
                } else {
                    eprintln!("Failed to install dependencies: {:?}", 
                        String::from_utf8_lossy(&result.stderr));
                }
            }
        }
    }

    fn load_config(bot_path: &str) -> Result<BotConfig, Box<dyn std::error::Error>> {
        let config_path = std::path::Path::new(bot_path).join("config.json");
        let content = std::fs::read_to_string(config_path)?;
        Ok(serde_json::from_str(&content)?)
    }

    pub fn save_config(&self, config: BotConfig) -> Result<(), Box<dyn std::error::Error>> {
        let config_path = std::path::Path::new(&self.bot_path).join("config.json");
        let content = serde_json::to_string_pretty(&config)?;
        std::fs::write(config_path, content)?;
        *self.config.lock().unwrap() = config;
        Ok(())
    }

    pub fn get_config(&self) -> BotConfig {
        self.config.lock().unwrap().clone()
    }

    pub fn get_bot_path(&self) -> String {
        self.bot_path.clone()
    }

    pub fn start_bot<R: tauri::Runtime>(&self, app_handle: tauri::AppHandle<R>) -> Result<(), String> {
        let mut process_guard = self.process.lock().unwrap();
        
        if let Some(bot_process) = process_guard.as_mut() {
            if matches!(bot_process.child.try_wait(), Ok(Some(_))) {
                *process_guard = None;
            }
        }

        if process_guard.is_some() {
            return Err("Bot is already running".to_string());
        }

        let bot_script = std::path::Path::new(&self.bot_path).join("bot.js");
        
        let mut child = Command::new("node")
            .arg(bot_script)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(|e| format!("Failed to start bot: {}", e))?;

        let stdin = child.stdin.take();

        // Читаем stdout
        if let Some(stdout) = child.stdout.take() {
            let handle = app_handle.clone();
            std::thread::spawn(move || {
                let reader = BufReader::new(stdout);
                for line in reader.lines().flatten() {
                    Self::parse_bot_output(&handle, &line);
                }
                // stdout закрылся: процесс бота завершился
                handle.emit("bot:status", BotStatus {
                    status: "offline".to_string(),
                    message: Some("Bot process exited".to_string()),
                }).ok();
            });
        }

        // Читаем stderr
        if let Some(stderr) = child.stderr.take() {
            let handle = app_handle.clone();
            std::thread::spawn(move || {
                let reader = BufReader::new(stderr);
                for line in reader.lines().flatten() {
                    let log = LogEntry {
                        id: uuid::Uuid::new_v4().to_string(),
                        timestamp: std::time::SystemTime::now()
                            .duration_since(std::time::UNIX_EPOCH)
                            .unwrap()
                            .as_millis() as u64,
                        level: "error".to_string(),
                        source: "bot".to_string(),
                        message: line,
                        formatted_html: None,
                    };
                    handle.emit("bot:log", log).ok();
                }
            });
        }

        *process_guard = Some(BotProcess { child, stdin });
        
        app_handle.emit("bot:status", BotStatus {
            status: "starting".to_string(),
            message: Some("Bot is starting...".to_string()),
        }).ok();

        Ok(())
    }

    fn parse_bot_output<R: tauri::Runtime>(handle: &tauri::AppHandle<R>, line: &str) {
        if let Some(rest) = line.strip_prefix("EVENT:") {
            if let Some((kind, json)) = rest.split_once(':') {
                if let Ok(data) = serde_json::from_str::<Value>(json) {
                    handle.emit(&format!("bot:{}", kind.to_lowercase()), data).ok();
                }
            }
        } else if line.starts_with("SYSTEM:") {
            let parts: Vec<&str> = line.splitn(3, ':').collect();
            if parts.len() >= 2 {
                match parts[1] {
                    "CONNECTED" => {
                        handle.emit("bot:status", BotStatus {
                            status: "online".to_string(),
                            message: Some("Bot connected".to_string()),
                        }).ok();
                    },
                    "DISCONNECTED" => {
                        handle.emit("bot:status", BotStatus {
                            // Процесс жив и переподключится сам, кнопка Stop должна работать
                            status: "connecting".to_string(),
                            message: Some("Reconnecting...".to_string()),
                        }).ok();
                    },
                    "CONNECTING" => {
                        handle.emit("bot:status", BotStatus {
                            status: "connecting".to_string(),
                            message: Some("Connecting...".to_string()),
                        }).ok();
                    },
                    "ERROR" => {
                        let msg = parts.get(2).map(|s| s.to_string()).unwrap_or_default();
                        let log = LogEntry {
                            id: uuid::Uuid::new_v4().to_string(),
                            timestamp: std::time::SystemTime::now()
                                .duration_since(std::time::UNIX_EPOCH)
                                .unwrap()
                                .as_millis() as u64,
                            level: "error".to_string(),
                            source: "system".to_string(),
                            message: msg,
                            formatted_html: None,
                        };
                        handle.emit("bot:log", log).ok();
                    },
                    "KICKED" => {
                        let msg = parts.get(2).map(|s| s.to_string()).unwrap_or_default();
                        handle.emit("bot:status", BotStatus {
                            status: "offline".to_string(),
                            message: Some(format!("Kicked: {}", msg)),
                        }).ok();
                    },
                    "INFO" => {
                        let log = LogEntry {
                            id: uuid::Uuid::new_v4().to_string(),
                            timestamp: std::time::SystemTime::now()
                                .duration_since(std::time::UNIX_EPOCH)
                                .unwrap()
                                .as_millis() as u64,
                            level: "info".to_string(),
                            source: "system".to_string(),
                            message: parts.get(2).map(|s| s.to_string()).unwrap_or_default(),
                            formatted_html: None,
                        };
                        handle.emit("bot:log", log).ok();
                    },
                    _ => {}
                }
            }
        } else if line.starts_with("CHAT_ANSI:") {
            let ansi_message = line.strip_prefix("CHAT_ANSI:").unwrap_or("");
            let formatted_html = parse_ansi_to_html(ansi_message);
            
            let log = LogEntry {
                id: uuid::Uuid::new_v4().to_string(),
                timestamp: std::time::SystemTime::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .unwrap()
                    .as_millis() as u64,
                level: "chat".to_string(),
                source: "game".to_string(),
                message: ansi_message.to_string(),
                formatted_html: Some(formatted_html),
            };
            handle.emit("bot:log", log).ok();
        } else if line.starts_with("CHAT_PLAIN:") {
            // Игнорируем plain версию
        } else {
            let log = LogEntry {
                id: uuid::Uuid::new_v4().to_string(),
                timestamp: std::time::SystemTime::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .unwrap()
                    .as_millis() as u64,
                level: "info".to_string(),
                source: "bot".to_string(),
                message: line.to_string(),
                formatted_html: None,
            };
            handle.emit("bot:log", log).ok();
        }
    }

    pub fn stop_bot<R: tauri::Runtime>(&self, app_handle: tauri::AppHandle<R>) -> Result<(), String> {
        let mut process_guard = self.process.lock().unwrap();
        
        if let Some(mut bot_process) = process_guard.take() {
            bot_process.child.kill().map_err(|e| format!("Failed to stop bot: {}", e))?;
            bot_process.child.wait().ok();
            
            // Отправляем событие об остановке
            app_handle.emit("bot:status", BotStatus {
                status: "offline".to_string(),
                message: Some("Bot stopped".to_string()),
            }).ok();
            
            Ok(())
        } else {
            Err("Bot is not running".to_string())
        }
    }

    pub fn send_command(&self, command: String) -> Result<(), String> {
        let mut process_guard = self.process.lock().unwrap();
        
        if let Some(bot_process) = process_guard.as_mut() {
            if let Some(stdin) = &mut bot_process.stdin {
                writeln!(stdin, "{}", command)
                    .map_err(|e| format!("Failed to send command: {}", e))?;
                stdin.flush()
                    .map_err(|e| format!("Failed to flush stdin: {}", e))?;
                Ok(())
            } else {
                Err("Bot stdin not available".to_string())
            }
        } else {
            Err("Bot is not running".to_string())
        }
    }

    pub fn move_item(&self, from_slot: i32, to_slot: i32) -> Result<(), String> {
        let command = format!("MOVE_ITEM {} {}", from_slot, to_slot);
        self.send_command(command)
    }

    pub fn drop_item(&self, slot: i32) -> Result<(), String> {
        let command = format!("DROP_ITEM {}", slot);
        self.send_command(command)
    }

    pub fn get_plugins_config(&self) -> Result<Value, Box<dyn std::error::Error>> {
        let plugins_path = std::path::Path::new(&self.bot_path).join("plugins.json");
        
        if plugins_path.exists() {
            let content = std::fs::read_to_string(plugins_path)?;
            Ok(serde_json::from_str(&content)?)
        } else {
            Ok(serde_json::json!([]))
        }
    }

    pub fn save_plugins_config(&self, plugins: Value) -> Result<(), Box<dyn std::error::Error>> {
        let plugins_path = std::path::Path::new(&self.bot_path).join("plugins.json");
        let content = serde_json::to_string_pretty(&plugins)?;
        std::fs::write(plugins_path, content)?;
        Ok(())
    }
}
