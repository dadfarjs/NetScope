use serde::de::DeserializeOwned;
use tauri::{plugin::PluginApi, AppHandle, Runtime};

use crate::models::*;

pub fn init<R: Runtime, C: DeserializeOwned>(
    app: &AppHandle<R>,
    _api: PluginApi<R, C>,
) -> crate::Result<NetworkInfo<R>> {
    Ok(NetworkInfo(app.clone()))
}

pub struct NetworkInfo<R: Runtime>(AppHandle<R>);

impl<R: Runtime> NetworkInfo<R> {
    pub fn get_network_info(
        &self,
    ) -> crate::Result<NetworkInfoResponse> {
        Err(crate::Error::UnsupportedPlatform)
    }

    pub fn scan_local_network(
        &self,
    ) -> crate::Result<NetworkScanResult> {
        Err(crate::Error::UnsupportedPlatform)
    }
}