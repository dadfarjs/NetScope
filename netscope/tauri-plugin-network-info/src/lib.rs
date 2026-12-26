mod commands;

#[cfg(desktop)]
mod desktop;

mod error;

#[cfg(mobile)]
mod mobile;

mod models;

pub use error::{Error, Result};
pub use models::{
    ConnectedDevice,
    NetworkInfoResponse,
    NetworkScanResult,
    RouterInfo,
};

#[cfg(desktop)]
pub use desktop::NetworkInfo;

#[cfg(mobile)]
pub use mobile::NetworkInfo;

use tauri::{
    plugin::{Builder, TauriPlugin},
    Manager,
    Runtime,
};

pub trait NetworkInfoExt<R: Runtime> {
    fn network_info(&self) -> &NetworkInfo<R>;
}

impl<R: Runtime, T: Manager<R>> NetworkInfoExt<R> for T {
    fn network_info(&self) -> &NetworkInfo<R> {
        self.state::<NetworkInfo<R>>().inner()
    }
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("network-info")
        .invoke_handler(tauri::generate_handler![
            commands::get_network_info,
            commands::scan_local_network,
        ])
        .setup(|app, api| {
            #[cfg(mobile)]
            let network_info = mobile::init(app, api)?;

            #[cfg(desktop)]
            let network_info = desktop::init(app, api)?;

            app.manage(network_info);

            Ok(())
        })
        .build()
}