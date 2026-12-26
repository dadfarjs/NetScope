
package com.plugin.network_info

import android.app.Activity
import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.wifi.WifiManager
import android.os.Build

import app.tauri.annotation.Command
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.Plugin
import app.tauri.plugin.JSObject

import org.json.JSONArray
import org.json.JSONObject

import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.Inet4Address
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.MulticastSocket
import java.net.NetworkInterface
import java.net.Socket
import java.net.SocketTimeoutException
import java.net.URL
import java.net.HttpURLConnection
import java.util.concurrent.Callable
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

@TauriPlugin
class ExamplePlugin(private val activity: Activity) : Plugin(activity) {

    private data class NetworkProperties(
        val localIp: String,
        val gatewayIp: String,
        val interfaceName: String,
        val networkType: String,
        val subnet: String,
        val dnsServers: List<String>,
        val prefixLength: Int
    )

    @Command
    fun getNetworkInfo(invoke: Invoke) {
        try {
            val network = getNetworkProperties()

            val result = JSObject().apply {
                put("localIp", network.localIp)
                put("gatewayIp", network.gatewayIp)
                put("interfaceName", network.interfaceName)
                put("networkType", network.networkType)
                put("subnet", network.subnet)
                put("dnsServers", JSONArray(network.dnsServers))
            }

            invoke.resolve(result)
        } catch (error: Exception) {
            invoke.reject(error.message ?: "Network information unavailable")
        }
    }

    @Command
    fun scanLocalNetwork(invoke: Invoke) {
        Thread {
            try {
                val result = discoverNetwork()

                activity.runOnUiThread {
                    invoke.resolve(result)
                }
            } catch (error: Exception) {
                activity.runOnUiThread {
                    invoke.reject(error.message ?: "Network scan failed")
                }
            }
        }.start()
    }

    private fun getNetworkProperties(): NetworkProperties {
        val manager = activity.getSystemService(
            Context.CONNECTIVITY_SERVICE
        ) as ConnectivityManager

        val network = manager.activeNetwork
            ?: throw Exception("No active network")

        val capabilities = manager.getNetworkCapabilities(network)
        val properties = manager.getLinkProperties(network)
            ?: throw Exception("Network properties unavailable")

        val linkAddress = properties.linkAddresses.firstOrNull {
            it.address is Inet4Address &&
                    !it.address.isLoopbackAddress
        } ?: throw Exception("IPv4 address not found")

        val localAddress = linkAddress.address as Inet4Address
        val localIp = localAddress.hostAddress ?: ""

        val gatewayIp = properties.routes.firstOrNull {
            it.isDefaultRoute &&
                    it.gateway is Inet4Address
        }?.gateway?.hostAddress ?: ""

        val dnsServers = properties.dnsServers
            .mapNotNull { it.hostAddress }
            .distinct()

        val networkType = when {
            capabilities?.hasTransport(
                NetworkCapabilities.TRANSPORT_WIFI
            ) == true -> "wifi"

            capabilities?.hasTransport(
                NetworkCapabilities.TRANSPORT_ETHERNET
            ) == true -> "ethernet"

            capabilities?.hasTransport(
                NetworkCapabilities.TRANSPORT_CELLULAR
            ) == true -> "cellular"

            else -> "unknown"
        }

        val prefixLength = linkAddress.prefixLength
        val subnet = calculateSubnet(localIp, prefixLength)

        return NetworkProperties(
            localIp = localIp,
            gatewayIp = gatewayIp,
            interfaceName = properties.interfaceName ?: "",
            networkType = networkType,
            subnet = subnet,
            dnsServers = dnsServers,
            prefixLength = prefixLength
        )
    }

    private fun discoverNetwork(): JSObject {
        val network = getNetworkProperties()
        val devices = JSONArray()

        // Current device
        devices.put(
            buildDetectedDevice(
                id = network.localIp,
                name = "${Build.MANUFACTURER} ${Build.MODEL}".trim(),
                type = detectLocalDeviceType(),
                ip = network.localIp,
                connection = network.networkType,
                manufacturer = Build.MANUFACTURER,
                model = Build.MODEL,
                operatingSystem = "Android ${Build.VERSION.RELEASE}",
                discoveryMethod = "local"
            )
        )

        // Router
        val routerInfo = discoverRouter(network.gatewayIp)

        if (network.gatewayIp.isNotBlank()) {
            devices.put(
                buildDetectedDevice(
                    id = network.gatewayIp,
                    name = routerInfo.optString("name", "Router"),
                    type = "router",
                    ip = network.gatewayIp,
                    connection = "unknown",
                    manufacturer = routerInfo.optString(
                        "manufacturer"
                    ).takeIf { it.isNotBlank() },
                    model = routerInfo.optString(
                        "model"
                    ).takeIf { it.isNotBlank() },
                    isRouter = true,
                    discoveryMethod = "gateway"
                )
            )
        }

        // TCP discovery
        val discoveredDevices = scanSubnet(network)

        for (device in discoveredDevices) {
            devices.put(device)
        }

        // SSDP / UPnP discovery
        val upnpDevices = discoverSsdpDevices()

        for (device in upnpDevices) {
            val ip = device.optString("ipAddress")

            val alreadyExists = (0 until devices.length()).any {
                devices.getJSONObject(it).optString("ipAddress") == ip
            }

            if (!alreadyExists && ip.isNotBlank()) {
                devices.put(device)
            }
        }

        return JSObject().apply {
            put("devices", devices)
            put("router", routerInfo)
            put("localIp", network.localIp)
            put("gatewayIp", network.gatewayIp)
            put("interface", network.interfaceName)
            put("networkType", network.networkType)
            put("subnet", network.subnet)
            put("dnsServers", JSONArray(network.dnsServers))
        }
    }

    private fun discoverRouter(ip: String): JSONObject {
        val result = JSONObject()

        if (ip.isBlank()) return result

        var manufacturer: String? = null
        var model: String? = null
        var firmware: String? = null
        var server: String? = null
        var pageTitle: String? = null

        val urls = listOf(
            "http://$ip",
            "https://$ip"
        )

        for (url in urls) {
            try {
                val connection = java.net.URL(url)
                    .openConnection() as java.net.HttpURLConnection

                connection.connectTimeout = 1500
                connection.readTimeout = 1500
                connection.instanceFollowRedirects = true
                connection.setRequestProperty(
                    "User-Agent",
                    "NetScope/1.0"
                )

                connection.connect()

                server = connection.getHeaderField("Server")
                    ?: server

                val body = connection.inputStream
                    .bufferedReader()
                    .use { it.readText().take(500_000) }

                val fingerprint = "$server $body"

                manufacturer = detectManufacturer(fingerprint)
                    ?: manufacturer

                model = Regex(
                    """(?i)(?:model|product)\s*[:=]\s*["']?([A-Z0-9._ -]{2,40})"""
                ).find(body)?.groupValues?.get(1)
                    ?: model

                firmware = Regex(
                    """(?i)firmware(?:\s+version)?\s*[:=]\s*["']?([A-Z0-9._-]{2,40})"""
                ).find(body)?.groupValues?.get(1)
                    ?: firmware

                pageTitle = Regex(
                    """(?is)<title[^>]*>(.*?)</title>"""
                ).find(body)?.groupValues?.get(1)
                    ?.trim()
                    ?: pageTitle

                connection.disconnect()
            } catch (_: Exception) {
                // Try the next URL.
            }
        }

        val upnpInfo = discoverUpnpDescription(ip)

        manufacturer = upnpInfo.optString(
            "manufacturer",
            manufacturer ?: ""
        ).ifBlank { manufacturer }

        model = upnpInfo.optString(
            "model",
            model ?: ""
        ).ifBlank { model }

        result.put("name", pageTitle ?: manufacturer ?: "Router")
        result.put("manufacturer", manufacturer ?: JSONObject.NULL)
        result.put("model", model ?: JSONObject.NULL)
        result.put("firmware", firmware ?: JSONObject.NULL)
        result.put("gatewayIp", ip)
        result.put("server", server ?: JSONObject.NULL)
        result.put("protocol", "IPv4")
        result.put("frequency", JSONObject.NULL)
        result.put("channel", JSONObject.NULL)
        result.put("security", JSONObject.NULL)

        return result
    }

    private fun detectManufacturer(value: String): String? {
        val fingerprints = mapOf(
            "TP-Link" to listOf("tp-link", "tplink"),
            "Huawei" to listOf("huawei"),
            "ZTE" to listOf("zte"),
            "ASUS" to listOf("asus"),
            "D-Link" to listOf("d-link", "dlink"),
            "NETGEAR" to listOf("netgear"),
            "Tenda" to listOf("tenda"),
            "Xiaomi" to listOf("xiaomi", "miwifi"),
            "MikroTik" to listOf("mikrotik"),
            "FRITZ!Box" to listOf("fritz.box", "avm"),
            "Linksys" to listOf("linksys"),
            "Cisco" to listOf("cisco"),
            "Mercusys" to listOf("mercusys"),
            "Ubiquiti" to listOf("ubiquiti", "unifi")
        )

        val normalized = value.lowercase()

        return fingerprints.entries.firstOrNull { entry ->
            entry.value.any { normalized.contains(it) }
        }?.key
    }

    private fun discoverUpnpDescription(ip: String): JSONObject {
        val result = JSONObject()

        try {
            val request = (
                    "M-SEARCH * HTTP/1.1\r\n" +
                            "HOST: 239.255.255.250:1900\r\n" +
                            "MAN: \"ssdp:discover\"\r\n" +
                            "MX: 2\r\n" +
                            "ST: upnp:rootdevice\r\n\r\n"
                    )

            val socket = DatagramSocket()
            socket.soTimeout = 2500

            val packet = DatagramPacket(
                request.toByteArray(),
                request.length,
                InetAddress.getByName("239.255.255.250"),
                1900
            )

            socket.send(packet)

            val buffer = ByteArray(8192)
            val response = DatagramPacket(buffer, buffer.size)

            try {
                socket.receive(response)

                val text = String(
                    response.data,
                    0,
                    response.length
                )

                val location = Regex(
                    """(?im)^LOCATION:\s*(.+)$"""
                ).find(text)?.groupValues?.get(1)?.trim()

                if (!location.isNullOrBlank()) {
                    val xml = fetchText(location)

                    result.put(
                        "manufacturer",
                        xmlTag(xml, "manufacturer") ?: JSONObject.NULL
                    )

                    result.put(
                        "model",
                        xmlTag(xml, "modelName") ?: JSONObject.NULL
                    )

                    result.put(
                        "name",
                        xmlTag(xml, "friendlyName") ?: "Router"
                    )
                }
            } catch (_: SocketTimeoutException) {
                // No UPnP response.
            }

            socket.close()
        } catch (_: Exception) {
            // UPnP is optional.
        }

        return result
    }

    private fun discoverSsdpDevices(): List<JSONObject> {
        val devices = mutableListOf<JSONObject>()

        val wifiManager = activity.applicationContext
            .getSystemService(Context.WIFI_SERVICE) as WifiManager

        val multicastLock = wifiManager.createMulticastLock(
            "NetScopeMulticast"
        )

        try {
            multicastLock.setReferenceCounted(false)
            multicastLock.acquire()

            val socket = MulticastSocket(null)
            socket.reuseAddress = true
            socket.bind(InetSocketAddress(1900))
            socket.soTimeout = 300

            val group = InetAddress.getByName("239.255.255.250")
            val networkInterface = NetworkInterface
                .getByInetAddress(
                    InetAddress.getByName(
                        getNetworkProperties().localIp
                    )
                )

            if (networkInterface != null) {
                socket.joinGroup(
                    InetSocketAddress(group, 1900),
                    networkInterface
                )
            }

            val request = (
                    "M-SEARCH * HTTP/1.1\r\n" +
                            "HOST: 239.255.255.250:1900\r\n" +
                            "MAN: \"ssdp:discover\"\r\n" +
                            "MX: 2\r\n" +
                            "ST: ssdp:all\r\n\r\n"
                    )

            val sendPacket = DatagramPacket(
                request.toByteArray(),
                request.length,
                group,
                1900
            )

            socket.send(sendPacket)

            val endTime = System.currentTimeMillis() + 3000

            while (System.currentTimeMillis() < endTime) {
                try {
                    val buffer = ByteArray(8192)
                    val packet = DatagramPacket(buffer, buffer.size)

                    socket.receive(packet)

                    val response = String(
                        packet.data,
                        0,
                        packet.length
                    )

                    val location = Regex(
                        """(?im)^LOCATION:\s*(.+)$"""
                    ).find(response)?.groupValues?.get(1)?.trim()

                    if (location.isNullOrBlank()) continue

                    val xml = fetchText(location)
                    if (xml.isBlank()) continue

                    val ip = packet.address.hostAddress ?: continue

                    if (devices.any {
                            it.optString("ipAddress") == ip
                        }) continue

                    val manufacturer = xmlTag(xml, "manufacturer")
                    val model = xmlTag(xml, "modelName")
                    val name = xmlTag(xml, "friendlyName")
                        ?: xmlTag(xml, "modelDescription")
                        ?: "UPnP device"
                    val upnpType = xmlTag(xml, "deviceType")
                    devices.add(
                        buildDetectedDevice(
                            id = ip,
                            name = name,
                            type = detectDeviceType(xml),
                            ip = ip,
                            connection = "unknown",
                            manufacturer = manufacturer,
                            model = model,
                            upnpType = upnpType,
                            discoveryMethod = "ssdp"
                        )
                    )
                } catch (_: SocketTimeoutException) {
                    // Continue receiving until timeout.
                } catch (_: Exception) {
                    break
                }
            }

            socket.close()
        } catch (_: Exception) {
            // SSDP discovery is best-effort.
        } finally {
            if (multicastLock.isHeld) {
                multicastLock.release()
            }
        }

        return devices
    }

    private fun scanSubnet(
        network: NetworkProperties
    ): List<JSONObject> {
        val prefix = network.prefixLength

        if (prefix !in 16..30) return emptyList()

        val local = ipv4ToLong(network.localIp)
        val mask = (-1L shl (32 - prefix)) and 0xFFFFFFFFL
        val networkAddress = local and mask
        val broadcast = networkAddress or (mask xor 0xFFFFFFFFL)

        val hostCount = broadcast - networkAddress - 1

        if (hostCount <= 0 || hostCount > 1024) {
            return emptyList()
        }

        val executor = Executors.newFixedThreadPool(48)

        return try {
            val tasks = (networkAddress + 1 until broadcast)
                .filter { it != local && it != ipv4ToLong(network.gatewayIp) }
                .map { address ->
                    Callable {
                        probeHost(longToIpv4(address))
                    }
                }

            executor.invokeAll(
                tasks,
                20,
                TimeUnit.SECONDS
            ).mapNotNull { future ->
                try {
                    future.get()
                } catch (_: Exception) {
                    null
                }
            }
        } finally {
            executor.shutdownNow()
        }
    }

    private fun probeHost(ip: String): JSONObject? {
        val openPorts = mutableListOf<Int>()

        val reachableByIcmp = try {
            InetAddress.getByName(ip).isReachable(250)
        } catch (_: Exception) {
            false
        }

        val ports = listOf(
            22, 23, 53, 80, 135, 139, 443,
            445, 554, 631, 1900, 2869,
            3389, 5000, 5357, 5555, 8008,
            8009, 8080, 8443, 9100
        )

        for (port in ports) {
            try {
                Socket().use { socket ->
                    socket.connect(
                        InetSocketAddress(ip, port),
                        180
                    )
                    openPorts.add(port)
                }
            } catch (_: Exception) {
                // Closed or filtered.
            }
        }

        if (!reachableByIcmp && openPorts.isEmpty()) {
            return null
        }

        val hostname = detectHostname(ip)

        val type = detectDeviceType(
            openPorts = openPorts,
            hostname = hostname
        )

        return buildDetectedDevice(
            id = ip,
            name = hostname ?: "Unknown device",
            type = type,
            ip = ip,
            connection = "unknown",
            openPorts = openPorts,
            discoveryMethod = "tcp"
        )
    }


    private fun buildDetectedDevice(
        id: String,
        name: String,
        type: String? = null,
        ip: String,
        connection: String = "unknown",
        manufacturer: String? = null,
        model: String? = null,
        isRouter: Boolean = false,
        openPorts: List<Int> = emptyList(),
        discoveryMethod: String = "tcp",
        upnpType: String? = null,
        operatingSystem: String? = null
    ): JSONObject {
        val hostname = detectHostname(ip)

        val detectedType = type
            ?.takeIf { it != "unknown" }
            ?: detectDeviceType(
                openPorts = openPorts,
                manufacturer = manufacturer,
                model = model,
                hostname = hostname,
                upnpType = upnpType,
                upnpName = name
            )

        val detectedOS = operatingSystem
            ?: detectOperatingSystem(
                ip = ip,
                openPorts = openPorts,
                hostname = hostname,
                manufacturer = manufacturer,
                model = model,
                upnpType = upnpType,
                deviceName = name,
                isRouter = isRouter
            )

        return createDevice(
            id = id,
            name = name.ifBlank {
                hostname ?: manufacturer ?: "Unknown device"
            },
            type = detectedType,
            ip = ip,
            connection = connection,
            os = detectedOS,
            macAddress = detectMacAddress(ip),
            manufacturer = manufacturer,
            model = model,
            hostname = hostname,
            isRouter = isRouter,
            openPorts = openPorts,
            discoveryMethod = discoveryMethod
        )
    }

    private fun createDevice(
        id: String,
        name: String,
        type: String,
        ip: String,
        connection: String = "unknown",
        os: String? = null,
        macAddress: String? = null,
        manufacturer: String? = null,
        model: String? = null,
        hostname: String? = null,
        isRouter: Boolean = false,
        openPorts: List<Int> = emptyList(),
        discoveryMethod: String? = null
    ): JSONObject {
        return JSONObject().apply {
            put("id", id)
            put("name", name)
            put("deviceType", type)
            put("operatingSystem", os ?: JSONObject.NULL)
            put("ipAddress", ip)
            put("macAddress", macAddress ?: JSONObject.NULL)
            put("manufacturer", manufacturer ?: JSONObject.NULL)
            put("model", model ?: JSONObject.NULL)
            put("hostname", hostname ?: JSONObject.NULL)
            put("connection", connection)
            put("isRouter", isRouter)
            put("openPorts", JSONArray(openPorts))
            put("discoveryMethod", discoveryMethod ?: JSONObject.NULL)
        }
    }

    private fun detectDeviceType(xml: String): String {
        val value = xml.lowercase()

        return when {
            value.contains("printer") -> "printer"
            value.contains("mediaserver") -> "tv"
            value.contains("internetgatewaydevice") -> "router"
            value.contains("phone") -> "phone"
            value.contains("tablet") -> "tablet"
            else -> "unknown"
        }
    }

    private fun fetchText(url: String): String {
        return try {
            val connection = java.net.URL(url)
                .openConnection() as java.net.HttpURLConnection

            connection.connectTimeout = 2000
            connection.readTimeout = 2000

            connection.inputStream.bufferedReader().use {
                it.readText().take(500_000)
            }.also {
                connection.disconnect()
            }
        } catch (_: Exception) {
            ""
        }
    }

    private fun xmlTag(xml: String, tag: String): String? {
        val pattern = Regex(
            """(?is)<(?:[\w.-]+:)?$tag[^>]*>(.*?)</(?:[\w.-]+:)?$tag\s*>"""
        )

        return pattern.find(xml)
            ?.groupValues
            ?.get(1)
            ?.replace(Regex("<!\\[CDATA\\[(.*?)]]>"), "$1")
            ?.trim()
            ?.takeIf { it.isNotBlank() }
    }

    private fun calculateSubnet(
        ip: String,
        prefix: Int
    ): String {
        val address = ipv4ToLong(ip)
        val mask = (-1L shl (32 - prefix)) and 0xFFFFFFFFL
        return longToIpv4(address and mask)
    }

    private fun ipv4ToLong(ip: String): Long {
        return ip.split(".").fold(0L) { result, part ->
            (result shl 8) or part.toLong()
        }
    }

    private fun longToIpv4(value: Long): String {
        return listOf(
            (value shr 24) and 255,
            (value shr 16) and 255,
            (value shr 8) and 255,
            value and 255
        ).joinToString(".")
    }

    private fun detectHostname(ip: String): String? {
        return try {
            val address = InetAddress.getByName(ip)
            val hostname = address.canonicalHostName

            hostname.takeIf {
                it.isNotBlank() &&
                        it != ip &&
                        !it.matches(Regex("""\d{1,3}(\.\d{1,3}){3}"""))
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun detectOperatingSystem(
        ip: String,
        openPorts: List<Int>,
        hostname: String?,
        manufacturer: String?,
        model: String?,
        upnpType: String?,
        deviceName: String?,
        isRouter: Boolean
    ): String {
        val identity = listOfNotNull(
            hostname,
            manufacturer,
            model,
            upnpType,
            deviceName
        ).joinToString(" ").lowercase()

        // Explicit identity fingerprints
        when {
            "android" in identity -> return "Android"
            "iphone" in identity || "ipad" in identity ||
                    "ios" in identity || "apple" in identity -> return "Apple OS"
            "windows" in identity -> return "Windows"
            "ubuntu" in identity -> return "Ubuntu Linux"
            "debian" in identity -> return "Debian Linux"
            "linux" in identity -> return "Linux"
            "macos" in identity || "mac os" in identity ||
                    "macbook" in identity || "imac" in identity -> return "macOS"
            "chromeos" in identity || "chromebook" in identity -> return "ChromeOS"
            "fritz.box" in identity || "mikrotik" in identity -> return "RouterOS (probable)"
        }

        // Router fingerprints
        if (isRouter) {
            return "Embedded Linux (probable)"
        }

        // Windows services
        if (openPorts.any { it in listOf(135, 139, 445, 3389) }) {
            return "Windows (probable)"
        }

        // SSH is common on Linux / Unix devices.
        if (22 in openPorts) {
            return "Linux/Unix (probable)"
        }

        // HTTP server fingerprint
        val serverHeaders = openPorts
            .filter { it in listOf(80, 443, 8080, 8443) }
            .mapNotNull { detectHttpServer(ip, it) }
            .joinToString(" ")
            .lowercase()

        return when {
            "microsoft-iis" in serverHeaders -> "Windows Server (probable)"
            "ubuntu" in serverHeaders -> "Ubuntu Linux (probable)"
            "nginx" in serverHeaders ||
                    "apache" in serverHeaders -> "Linux/Unix (probable)"
            else -> "Unknown"
        }
    }

    private fun detectLocalDeviceType(): String {
        val identity = "${Build.MANUFACTURER} ${Build.MODEL}".lowercase()

        return when {
            "tablet" in identity -> "tablet"
            else -> "phone"
        }
    }

    private fun detectHttpServer(ip: String, port: Int): String? {
        val protocol = if (port == 443 || port == 8443) {
            "https"
        } else {
            "http"
        }

        return try {
            val connection = URL("$protocol://$ip:$port")
                .openConnection() as HttpURLConnection

            connection.connectTimeout = 1500
            connection.readTimeout = 1500
            connection.requestMethod = "HEAD"

            try {
                connection.connect()
                connection.getHeaderField("Server")
            } finally {
                connection.disconnect()
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun detectDeviceType(
        openPorts: List<Int> = emptyList(),
        manufacturer: String? = null,
        model: String? = null,
        hostname: String? = null,
        upnpType: String? = null,
        upnpName: String? = null
    ): String {
        val identity = listOfNotNull(
            manufacturer,
            model,
            hostname,
            upnpType,
            upnpName
        ).joinToString(" ").lowercase()

        return when {
            listOf("printer", "print server").any { it in identity } ||
                    9100 in openPorts || 631 in openPorts -> "printer"

            listOf("playstation", "xbox", "nintendo").any {
                it in identity
            } -> "console"

            listOf(
                "chromecast", "smarttv", "smart tv",
                "television", "mediarenderer", "mediaserver"
            ).any { it in identity } ||
                    8008 in openPorts || 8009 in openPorts -> "tv"

            listOf("tablet", "ipad").any { it in identity } -> "tablet"

            listOf(
                "iphone", "android phone", "smartphone"
            ).any { it in identity } -> "phone"

            listOf("laptop", "notebook", "macbook").any {
                it in identity
            } -> "laptop"

            listOf("desktop", "workstation", "imac").any {
                it in identity
            } || 3389 in openPorts -> "desktop"

            listOf("router", "gateway", "internetgatewaydevice").any {
                it in identity
            } -> "router"

            else -> "unknown"
        }
    }

    private fun detectMacAddress(ip: String): String? {
        return try {
            val process = Runtime.getRuntime().exec(
                arrayOf("ip", "neigh", "show", ip)
            )

            val output = process.inputStream
                .bufferedReader()
                .use { it.readText() }

            process.waitFor()

            Regex("""(?i)\b(?:[0-9a-f]{2}:){5}[0-9a-f]{2}\b""")
                .find(output)
                ?.value
                ?.uppercase()
        } catch (_: Exception) {
            null
        }
    }
}
