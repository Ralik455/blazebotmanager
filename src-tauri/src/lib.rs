mod bot;

use bot::{BotConfig, BotManager};
use serde::{Serialize, Deserialize};
use serde_json::Value;
use std::sync::Mutex;
use tauri::{Manager, State};

struct AppState {
    bot_manager: Mutex<BotManager>,
}

#[tauri::command]
fn get_bot_config(state: State<AppState>) -> Result<BotConfig, String> {
    let manager = state.bot_manager.lock().unwrap();
    Ok(manager.get_config())
}

#[tauri::command]
fn get_bot_path(state: State<AppState>) -> Result<String, String> {
    let manager = state.bot_manager.lock().unwrap();
    Ok(manager.get_bot_path())
}

#[tauri::command]
fn update_bot_config(state: State<AppState>, config: BotConfig) -> Result<(), String> {
    let manager = state.bot_manager.lock().unwrap();
    manager.save_config(config).map_err(|e| e.to_string())
}

#[tauri::command]
fn get_plugins_config(state: State<AppState>) -> Result<Value, String> {
    let manager = state.bot_manager.lock().unwrap();
    manager.get_plugins_config().map_err(|e| e.to_string())
}

#[tauri::command]
fn save_plugins_config(state: State<AppState>, plugins: Value) -> Result<(), String> {
    let manager = state.bot_manager.lock().unwrap();
    manager.save_plugins_config(plugins).map_err(|e| e.to_string())
}

#[tauri::command]
fn start_bot(state: State<AppState>, app_handle: tauri::AppHandle) -> Result<(), String> {
    let manager = state.bot_manager.lock().unwrap();
    manager.start_bot(app_handle)
}

#[tauri::command]
fn stop_bot(state: State<AppState>, app_handle: tauri::AppHandle) -> Result<(), String> {
    let manager = state.bot_manager.lock().unwrap();
    manager.stop_bot(app_handle)
}

#[tauri::command]
fn send_command(state: State<AppState>, command: String) -> Result<(), String> {
    let manager = state.bot_manager.lock().unwrap();
    manager.send_command(command)
}

#[tauri::command]
fn move_item(state: State<AppState>, from_slot: i32, to_slot: i32) -> Result<(), String> {
    let manager = state.bot_manager.lock().unwrap();
    manager.move_item(from_slot, to_slot)
}

#[tauri::command]
fn drop_item(state: State<AppState>, slot: i32) -> Result<(), String> {
    let manager = state.bot_manager.lock().unwrap();
    manager.drop_item(slot)
}

#[tauri::command]
async fn check_nodejs_installed() -> Result<bool, String> {
    // Проверяем доступность node через команду
    match std::process::Command::new("node")
        .arg("--version")
        .output()
    {
        Ok(output) => Ok(output.status.success()),
        Err(_) => Ok(false),
    }
}

#[tauri::command]
async fn get_nodejs_version() -> Result<String, String> {
    match std::process::Command::new("node")
        .arg("--version")
        .output()
    {
        Ok(output) if output.status.success() => {
            Ok(String::from_utf8_lossy(&output.stdout).trim().to_string())
        }
        _ => Err("Node.js not found".to_string()),
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct UpdateInfo {
    version: String,
    download_url: String,
    notes: String,
}

#[tauri::command]
async fn check_for_updates() -> Result<Option<UpdateInfo>, String> {
    // Проверяем последний релиз на GitHub
    let client = reqwest::Client::builder()
        .user_agent("BlazeBotManager")
        .build()
        .map_err(|e| e.to_string())?;
    
    let response = client
        .get("https://api.github.com/repos/Ralik455/blazebotmanager/releases/latest")
        .send()
        .await
        .map_err(|e| e.to_string())?;
    
    if !response.status().is_success() {
        return Ok(None);
    }
    
    let release: serde_json::Value = response.json().await.map_err(|e| e.to_string())?;
    
    let latest_version = release["tag_name"].as_str().unwrap_or("").trim_start_matches('v');
    let current_version = env!("CARGO_PKG_VERSION");
    
    if latest_version > current_version {
        // Ищем .exe файл в assets
        let download_url = release["assets"]
            .as_array()
            .and_then(|assets| {
                assets.iter().find(|asset| {
                    asset["name"].as_str().unwrap_or("").ends_with(".exe")
                })
            })
            .and_then(|asset| asset["browser_download_url"].as_str())
            .unwrap_or("")
            .to_string();
        
        Ok(Some(UpdateInfo {
            version: latest_version.to_string(),
            download_url,
            notes: release["body"].as_str().unwrap_or("").to_string(),
        }))
    } else {
        Ok(None)
    }
}

#[tauri::command]
async fn download_update(
    url: String,
    app_handle: tauri::AppHandle,
) -> Result<String, String> {
    use std::io::Write;
    
    let client = reqwest::Client::builder()
        .user_agent("BlazeBotManager")
        .build()
        .map_err(|e| e.to_string())?;
    
    let response = client
        .get(&url)
        .send()
        .await
        .map_err(|e| e.to_string())?;
    
    let total_size = response.content_length().unwrap_or(0);
    
    // Сохраняем во временную папку
    let temp_dir = std::env::temp_dir();
    let file_path = temp_dir.join("BlazeBotManager_Setup.exe");
    
    let mut file = std::fs::File::create(&file_path).map_err(|e| e.to_string())?;
    let mut downloaded: u64 = 0;
    let mut stream = response.bytes_stream();
    
    use futures_util::StreamExt;
    
    while let Some(chunk) = stream.next().await {
        let chunk = chunk.map_err(|e| e.to_string())?;
        file.write_all(&chunk).map_err(|e| e.to_string())?;
        downloaded += chunk.len() as u64;
        
        // Отправляем прогресс
        let progress = if total_size > 0 {
            (downloaded as f64 / total_size as f64 * 100.0) as u32
        } else {
            0
        };
        
        let _ = app_handle.emit_all("download-progress", progress);
    }
    
    Ok(file_path.to_string_lossy().to_string())
}

#[tauri::command]
async fn install_update(installer_path: String, app_handle: tauri::AppHandle) -> Result<(), String> {
    // Запускаем установщик
    std::process::Command::new("cmd")
        .args(&["/C", "start", "", &installer_path])
        .spawn()
        .map_err(|e| e.to_string())?;
    
    // Даём время запуститься установщику
    tokio::time::sleep(tokio::time::Duration::from_secs(1)).await;
    
    // Закрываем приложение
    app_handle.exit(0);
    
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }

            // Инициализируем BotManager
            app.manage(AppState {
                bot_manager: Mutex::new(BotManager::new()),
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_bot_config,
            get_bot_path,
            update_bot_config,
            get_plugins_config,
            save_plugins_config,
            start_bot,
            stop_bot,
            send_command,
            move_item,
            drop_item,
            check_nodejs_installed,
            get_nodejs_version,
            check_for_updates,
            download_update,
            install_update
        ])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
