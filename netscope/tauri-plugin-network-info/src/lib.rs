use tauri::{
  plugin::{Builder, TauriPlugin},
  Manager, Runtime,
};

pub use models::*;

#[cfg(desktop)]
mod desktop;
#[cfg(mobile)]
mod mobile;

mod commands;
mod error;
mod models;

pub use error::{Error, Result};

#[cfg(desktop)]
use desktop::NetworkInfo;
#[cfg(mobile)]
use mobile::NetworkInfo;

/// Extensions to [`tauri::App`], [`tauri::AppHandle`] and [`tauri::Window`] to access the network-info APIs.
pub trait NetworkInfoExt<R: Runtime> {
  fn network_info(&self) -> &NetworkInfo<R>;
}

impl<R: Runtime, T: Manager<R>> crate::NetworkInfoExt<R> for T {
  fn network_info(&self) -> &NetworkInfo<R> {
    self.state::<NetworkInfo<R>>().inner()
  }
}

/// Initializes the plugin.
pub fn init<R: Runtime>() -> TauriPlugin<R> {
  Builder::new("network-info")
    .invoke_handler(tauri::generate_handler![commands::ping])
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
