use tauri::{command, AppHandle, Runtime};

use crate::models::{
    NetworkInfoResponse,
    NetworkScanResult,
};

use crate::{
    NetworkInfoExt,
    Result,
};

#[command]
pub(crate) async fn get_network_info<R: Runtime>(
    app: AppHandle<R>,
) -> Result<NetworkInfoResponse> {
    app.network_info().get_network_info()
}

#[command]
pub(crate) async fn scan_local_network<R: Runtime>(
    app: AppHandle<R>,
) -> Result<NetworkScanResult> {
    app.network_info().scan_local_network()
}