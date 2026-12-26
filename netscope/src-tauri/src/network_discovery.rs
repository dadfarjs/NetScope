use tauri::{AppHandle, Runtime};
use tauri_plugin_network_info::NetworkInfoExt;

pub use tauri_plugin_network_info::{
    ConnectedDevice,
    NetworkScanResult,
    RouterInfo,
};

pub async fn scan_local_network<R: Runtime>(
    app: AppHandle<R>,
) -> Result<NetworkScanResult, String> {
    app.network_info()
        .scan_local_network()
        .map_err(|error| error.to_string())
}