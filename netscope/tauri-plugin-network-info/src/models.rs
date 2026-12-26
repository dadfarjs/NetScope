
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Default, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NetworkInfoResponse {
    pub local_ip: Option<String>,
    pub gateway_ip: Option<String>,
    pub interface_name: Option<String>,
    pub network_type: String,
    pub subnet: Option<String>,
    pub prefix_length: Option<u8>,
    #[serde(default)]
    pub dns_servers: Vec<String>,
}


#[derive(Debug, Clone, Default, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConnectedDevice {
    pub id: String,
    pub name: String,
    pub device_type: String,
    pub operating_system: Option<String>,
    pub ip_address: String,
    pub mac_address: Option<String>,
    pub manufacturer: Option<String>,
    pub connection: String,
    pub is_router: bool,
}

#[derive(Debug, Clone, Default, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RouterInfo {
    pub name: Option<String>,
    pub manufacturer: Option<String>,
    pub model: Option<String>,
    pub gateway_ip: Option<String>,
    pub mac_address: Option<String>,
    pub firmware: Option<String>,
    pub protocol: Option<String>,
    pub frequency: Option<String>,
    pub channel: Option<String>,
    pub security: Option<String>,
    pub subnet: Option<String>,

    #[serde(default)]
    pub dns_servers: Vec<String>,
}

#[derive(Debug, Clone, Default, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NetworkScanResult {
    pub devices: Vec<ConnectedDevice>,
    pub router: Option<RouterInfo>,
    pub local_ip: Option<String>,
    pub gateway_ip: Option<String>,
    pub interface: Option<String>,
    pub network_type: String,
    pub subnet: Option<String>,

    #[serde(default)]
    pub dns_servers: Vec<String>,
}