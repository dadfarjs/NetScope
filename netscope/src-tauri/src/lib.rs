use serde::Serialize;
use std::time::{Duration, Instant};
use tauri::{Manager, State};
use tokio::net::TcpStream;
use tokio::time::timeout;

mod network_discovery;
mod storage;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct TcpResult {
    host: String,
    port: u16,
    latency_ms: f64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct HttpResult {
    url: String,
    status: u16,
    latency_ms: f64,
    content_length: Option<u64>,
    server: Option<String>,
    final_url: String,
}

#[tauri::command]
async fn tcp_check(
    host: String,
    port: u16,
    db: State<'_, storage::Database>,
) -> Result<TcpResult, String> {
    let host = host.trim().to_string();

    if host.is_empty() || port == 0 {
        return Err("Invalid host or port".to_string());
    }

    let address = format!("{host}:{port}");
    let start = Instant::now();

    match timeout(Duration::from_secs(5), TcpStream::connect(&address)).await {
        Ok(Ok(_stream)) => {
            let latency_ms = start.elapsed().as_secs_f64() * 1000.0;

            if let Err(error) = db.save_tcp_result(&host, port, latency_ms) {
                eprintln!("Failed to save TCP history: {error}");
            }

            Ok(TcpResult {
                host,
                port,
                latency_ms,
            })
        }
        Ok(Err(error)) => Err(error.to_string()),
        Err(_) => Err("Connection timed out".to_string()),
    }
}

#[tauri::command]
async fn dns_lookup(
    domain: String,
    db: State<'_, storage::Database>,
) -> Result<Vec<String>, String> {
    let domain = domain.trim();

    if domain.is_empty() {
        return Err("Domain cannot be empty".to_string());
    }

    let addresses = tokio::net::lookup_host((domain, 0))
        .await
        .map_err(|error| error.to_string())?;

    let mut ips: Vec<String> = addresses
        .map(|address| address.ip().to_string())
        .collect();

    ips.sort();
    ips.dedup();

    if ips.is_empty() {
        return Err("No IP addresses found".to_string());
    }

    if let Err(error) = db.save_dns_result(domain, &ips) {
        eprintln!("Failed to save DNS history: {error}");
    }

    Ok(ips)
}

#[tauri::command]
async fn http_check(
    url: String,
    db: State<'_, storage::Database>,
) -> Result<HttpResult, String> {
    let url = url.trim().to_string();

    let parsed = reqwest::Url::parse(&url)
        .map_err(|error| error.to_string())?;

    if !matches!(parsed.scheme(), "http" | "https") {
        return Err("Only HTTP and HTTPS are supported".to_string());
    }

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(15))
        .redirect(reqwest::redirect::Policy::limited(5))
        .build()
        .map_err(|error| error.to_string())?;

    let start = Instant::now();

    let response = client
        .get(&url)
        .send()
        .await
        .map_err(|error| error.to_string())?;

    let latency_ms = start.elapsed().as_secs_f64() * 1000.0;
    let status = response.status().as_u16();
    let content_length = response.content_length();

    let server = response
        .headers()
        .get("server")
        .and_then(|value| value.to_str().ok())
        .map(String::from);

    let final_url = response.url().to_string();

    if let Err(error) = db.save_http_result(
        &url,
        status,
        latency_ms,
        content_length,
        server.as_deref(),
        &final_url,
    ) {
        eprintln!("Failed to save HTTP history: {error}");
    }

    Ok(HttpResult {
        url,
        status,
        latency_ms,
        content_length,
        server,
        final_url,
    })
}

#[tauri::command]
fn get_tcp_history(
    db: State<'_, storage::Database>,
    limit: Option<u32>,
) -> Result<Vec<storage::TcpHistoryItem>, String> {
    db.get_tcp_history(limit.unwrap_or(50).clamp(1, 200))
}

#[tauri::command]
fn get_dns_history(
    db: State<'_, storage::Database>,
    limit: Option<u32>,
) -> Result<Vec<storage::DnsHistoryItem>, String> {
    db.get_dns_history(limit.unwrap_or(50).clamp(1, 200))
}

#[tauri::command]
fn get_http_history(
    db: State<'_, storage::Database>,
    limit: Option<u32>,
) -> Result<Vec<storage::HttpHistoryItem>, String> {
    db.get_http_history(limit.unwrap_or(50).clamp(1, 200))
}

#[tauri::command]
fn start_monitor_session(
    host: String,
    port: u16,
    db: State<'_, storage::Database>,
) -> Result<i64, String> {
    let host = host.trim();

    if host.is_empty() || port == 0 {
        return Err("Invalid host or port".to_string());
    }

    db.start_monitor_session(host, port)
}

#[tauri::command]
fn save_monitor_sample(
    session_id: i64,
    latency_ms: Option<f64>,
    db: State<'_, storage::Database>,
) -> Result<(), String> {
    if let Some(latency) = latency_ms {
        if !latency.is_finite() || latency < 0.0 {
            return Err("Invalid latency value".to_string());
        }
    }

    db.save_monitor_sample(session_id, latency_ms)
}

#[tauri::command]
fn end_monitor_session(
    session_id: i64,
    db: State<'_, storage::Database>,
) -> Result<(), String> {
    db.end_monitor_session(session_id)
}

#[tauri::command]
fn get_monitor_history(
    db: State<'_, storage::Database>,
    limit: Option<u32>,
) -> Result<Vec<storage::MonitorSessionItem>, String> {
    db.get_monitor_history(limit.unwrap_or(50).clamp(1, 200))
}

#[tauri::command]
async fn monitor_check(
    host: String,
    port: u16,
) -> Result<TcpResult, String> {
    let host = host.trim().to_string();

    if host.is_empty() || port == 0 {
        return Err("Invalid host or port".to_string());
    }

    let address = format!("{host}:{port}");
    let start = Instant::now();

    match timeout(Duration::from_secs(5), TcpStream::connect(&address)).await {
        Ok(Ok(_stream)) => Ok(TcpResult {
            host,
            port,
            latency_ms: start.elapsed().as_secs_f64() * 1000.0,
        }),
        Ok(Err(error)) => Err(error.to_string()),
        Err(_) => Err("Connection timed out".to_string()),
    }
}

#[tauri::command]
fn clear_monitor_history(
    db: State<'_, storage::Database>,
) -> Result<(), String> {
    db.clear_monitor_history()
}

#[tauri::command]
async fn check_internet() -> bool {
    let client = match reqwest::Client::builder()
        .timeout(Duration::from_secs(2))
        .build()
    {
        Ok(client) => client,
        Err(_) => return false,
    };

    match client
        .get("https://connectivitycheck.gstatic.com/generate_204")
        .send()
        .await
    {
        Ok(response) => response.status().as_u16() == 204,
        Err(_) => false,
    }
}

#[tauri::command]
async fn scan_local_network(
    app: tauri::AppHandle,
) -> Result<network_discovery::NetworkScanResult, String> {
    network_discovery::scan_local_network(app).await
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_network_info::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;

            std::fs::create_dir_all(&data_dir)?;

            let database_path = data_dir.join("netscope.db");
            let database = storage::Database::new(&database_path)?;

            let recovered = database.close_unfinished_sessions()?;

            if recovered > 0 {
                println!("Recovered {recovered} unfinished monitor sessions");
            }

            app.manage(database);

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            tcp_check,
            dns_lookup,
            http_check,
            get_tcp_history,
            get_dns_history,
            get_http_history,
            start_monitor_session,
            save_monitor_sample,
            end_monitor_session,
            get_monitor_history,
            monitor_check,
            clear_monitor_history,
            check_internet,
            scan_local_network,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}