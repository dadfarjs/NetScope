use serde::de::DeserializeOwned;
use tauri::{
    plugin::{PluginApi, PluginHandle},
    AppHandle,
    Runtime,
};

use crate::models::{
    NetworkInfoResponse,
    NetworkScanResult,
};

pub fn init<R: Runtime, C: DeserializeOwned>(
    _app: &AppHandle<R>,
    api: PluginApi<R, C>,
) -> crate::Result<NetworkInfo<R>> {
    #[cfg(target_os = "android")]
    let handle = api.register_android_plugin(
        "com.plugin.network_info",
        "ExamplePlugin",
    )?;

    #[cfg(target_os = "ios")]
    let handle = api.register_ios_plugin(init_plugin_network_info)?;

    Ok(NetworkInfo(handle))
}

#[cfg(target_os = "ios")]
tauri::ios_plugin_binding!(init_plugin_network_info);

pub struct NetworkInfo<R: Runtime>(PluginHandle<R>);

impl<R: Runtime> NetworkInfo<R> {
    pub fn get_network_info(
        &self,
    ) -> crate::Result<NetworkInfoResponse> {
        self.0
            .run_mobile_plugin("getNetworkInfo", ())
            .map_err(Into::into)
    }

    pub fn scan_local_network(
        &self,
    ) -> crate::Result<NetworkScanResult> {
        self.0
            .run_mobile_plugin("scanLocalNetwork", ())
            .map_err(Into::into)
    }
}