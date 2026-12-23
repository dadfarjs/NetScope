
use serde::Serialize;
use std::{
    fs,
    net::{Ipv4Addr, SocketAddr, UdpSocket},
    time::Duration,
};
use tokio::{
    net::TcpStream,
    task::JoinSet,
    time::timeout,
};

#[derive(Serialize)]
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

#[derive(Serialize)]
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
    pub dns_servers: Vec<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NetworkScanResult {
    pub devices: Vec<ConnectedDevice>,
    pub router: Option<RouterInfo>,
    pub local_ip: Option<String>,
    pub gateway_ip: Option<String>,
    pub interface: Option<String>,
}

fn read_default_route() -> Result<(String, Ipv4Addr, Ipv4Addr), String> {
    let content = fs::read_to_string("/proc/net/route")
        .map_err(|e| format!("Cannot read routing table: {e}"))?;

    for line in content.lines().skip(1) {
        let fields: Vec<&str> = line.split_whitespace().collect();

        if fields.len() < 8 || fields[1] != "00000000" {
            continue;
        }

        let flags = u16::from_str_radix(fields[3], 16)
            .map_err(|e| e.to_string())?;

        if flags & 1 == 0 {
            continue;
        }

        let gateway_value = u32::from_str_radix(fields[2], 16)
            .map_err(|e| e.to_string())?;

        let mask_value = u32::from_str_radix(fields[7], 16)
            .map_err(|e| e.to_string())?;

        let gateway = Ipv4Addr::from(gateway_value.to_le_bytes());
        let mask = Ipv4Addr::from(mask_value.to_le_bytes());

        return Ok((fields[0].to_string(), gateway, mask));
    }

    Err("Default gateway not found".to_string())
}

fn get_local_ip(gateway: Ipv4Addr) -> Result<Ipv4Addr, String> {
    let socket = UdpSocket::bind("0.0.0.0:0")
        .map_err(|e| e.to_string())?;

    socket
        .connect(SocketAddr::from((gateway, 9)))
        .map_err(|e| e.to_string())?;

    match socket.local_addr().map_err(|e| e.to_string())?.ip() {
        std::net::IpAddr::V4(ip) => Ok(ip),
        _ => Err("IPv4 address not available".to_string()),
    }
}

fn get_arp_devices(interface: &str) -> Vec<ConnectedDevice> {
    let Ok(content) = fs::read_to_string("/proc/net/arp") else {
        return Vec::new();
    };

    let connection = if interface.starts_with("wlan")
        || interface.starts_with("wifi")
    {
        "wifi"
    } else if interface.starts_with("eth")
        || interface.starts_with("en")
    {
        "ethernet"
    } else {
        "unknown"
    };

    content
        .lines()
        .skip(1)
        .filter_map(|line| {
            let fields: Vec<&str> = line.split_whitespace().collect();

            if fields.len() < 6 || fields[5] != interface {
                return None;
            }

            let ip = fields[0];
            let mac = fields[3];

            if mac == "00:00:00:00:00:00" || mac == "00:00:00:00:00:00" {
                return None;
            }

            Some(ConnectedDevice {
                id: ip.to_string(),
                name: ip.to_string(),
                device_type: "unknown".to_string(),
                operating_system: None,
                ip_address: ip.to_string(),
                mac_address: Some(mac.to_string()),
                manufacturer: None,
                connection: connection.to_string(),
                is_router: false,
            })
        })
        .collect()
}

async fn scan_subnet(
    local_ip: Ipv4Addr,
    gateway: Ipv4Addr,
    mask: Ipv4Addr,
) {
    let network = u32::from(local_ip) & u32::from(mask);
    let broadcast = network | !u32::from(mask);
    let local = u32::from(local_ip);

    let mut tasks = JoinSet::new();
    let mut scanned = 0usize;

    for address in network.saturating_add(1)..broadcast {
        if address == local || address == u32::from(gateway) {
            continue;
        }

        if scanned >= 254 {
            break;
        }

        let ip = Ipv4Addr::from(address);

        tasks.spawn(async move {
            let address = SocketAddr::from((ip, 80));

            let _ = timeout(
                Duration::from_millis(350),
                TcpStream::connect(address),
            )
            .await;
        });

        scanned += 1;

        if tasks.len() >= 32 {
            let _ = tasks.join_next().await;
        }
    }

    while tasks.join_next().await.is_some() {}
}

fn get_gateway_mac(gateway: Ipv4Addr, interface: &str) -> Option<String> {
    get_arp_devices(interface)
        .into_iter()
        .find(|device| device.ip_address == gateway.to_string())
        .and_then(|device| device.mac_address)
}

pub async fn scan_local_network() -> Result<NetworkScanResult, String> {
    #[cfg(not(any(target_os = "android", target_os = "linux")))]
    {
        return Err(
            "Network discovery is not implemented for this platform yet."
                .to_string(),
        );
    }

    #[cfg(any(target_os = "android", target_os = "linux"))]
    {
        let (interface, gateway, mask) = read_default_route()?;
        let local_ip = get_local_ip(gateway)?;

        // Populate the ARP table using limited TCP probes.
        scan_subnet(local_ip, gateway, mask).await;

        // Give the operating system time to update its neighbor table.
        tokio::time::sleep(Duration::from_millis(250)).await;

        let mut devices = get_arp_devices(&interface);

        let gateway_mac = get_gateway_mac(gateway, &interface);

        // Ensure the gateway appears in the device list.
        if !devices.iter().any(|d| d.ip_address == gateway.to_string()) {
            devices.push(ConnectedDevice {
                id: gateway.to_string(),
                name: "Default Gateway".to_string(),
                device_type: "router".to_string(),
                operating_system: None,
                ip_address: gateway.to_string(),
                mac_address: gateway_mac.clone(),
                manufacturer: None,
                connection: "unknown".to_string(),
                is_router: true,
            });
        } else if let Some(device) = devices
            .iter_mut()
            .find(|d| d.ip_address == gateway.to_string())
        {
            device.device_type = "router".to_string();
            device.name = "Default Gateway".to_string();
            device.is_router = true;
        }

        devices.sort_by(|a, b| a.ip_address.cmp(&b.ip_address));

        let router = Some(RouterInfo {
            name: Some("Default Gateway".to_string()),
            manufacturer: None,
            model: None,
            gateway_ip: Some(gateway.to_string()),
            mac_address: gateway_mac,
            firmware: None,
            protocol: None,
            frequency: None,
            channel: None,
            security: None,
            subnet: Some(mask.to_string()),
            dns_servers: Vec::new(),
        });

        Ok(NetworkScanResult {
            devices,
            router,
            local_ip: Some(local_ip.to_string()),
            gateway_ip: Some(gateway.to_string()),
            interface: Some(interface),
        })
    }
}
