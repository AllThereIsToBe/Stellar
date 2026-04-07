/// Stellar desktop application — Tauri 2 + Rust backend.
/// Provides native OS integration: keychain, notifications, file watchers.

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![greet])
        .run(tauri::generate_context!())
        .expect("error while running stellar");
}

/// Simple greet command for testing Tauri <-> JS bridge.
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! Welcome to Stellar.", name)
}
