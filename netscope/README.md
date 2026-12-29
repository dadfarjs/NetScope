# NetScope

**A network diagnostics and monitoring application built with Rust, Tauri, React, and TypeScript.**

NetScope is a personal software engineering project focused on exploring network diagnostics, native system integration, and communication between a modern frontend and a Rust backend. The application is currently being developed with Android as its primary target.

## Overview

NetScope brings practical network troubleshooting tools into one interface. It combines a React-based dashboard with native Rust commands, while keeping local data access inside the backend.

## Features

- **Connection status** — checks whether the device can reach the internet.
- **TCP connection test** — tests connectivity to a configurable host and port, and measures connection latency.
- **DNS lookup** — resolves a domain and displays returned IP addresses, including IPv4 and IPv6 when available.
- **HTTP diagnostics** — sends an HTTP(S) request and reports response status, request latency, content length, server header when available, and final URL after redirects.
- **Network monitoring** — records repeated latency samples for a target host and presents metrics such as average latency, jitter, and packet loss.
- **Test history** — stores TCP, DNS, HTTP, and monitoring results locally.
- **Local network discovery (experimental)** — an in-progress feature for discovering connected devices and collecting available router/network information. Results depend on Android version, device permissions, and network restrictions; device identification is not yet reliable on every network.

> **Development status:** NetScope is a work in progress. Download/upload bandwidth measurement is not implemented yet, and local network device discovery is still experimental.

## Technology Stack

### Frontend

- **React 19** — component-based user interface.
- **TypeScript** — static typing for frontend code.
- **TanStack Router** — file-based routing and navigation.
- **TanStack Query** — data-fetching and asynchronous state tooling.
- **shadcn/ui with Base UI** — reusable UI primitives and component patterns.
- **Tailwind CSS 4** — styling.
- **Lucide React** — interface icons.
- **Vite** — frontend development server and build tooling.
- **Bun** — package manager and JavaScript runtime/tooling.

### Backend and native layer

- **Rust** — network operations, application commands, and local persistence.
- **Tauri 2** — desktop/mobile application shell and frontend-to-native communication.
- **Tokio** — asynchronous TCP and DNS operations.
- **Reqwest** — HTTP(S) diagnostics.
- **SQLite via rusqlite** — local storage for test results and monitoring history.
- **Serde / serde_json** — serialization between Rust and the frontend.
- **Custom Tauri network-info plugin** — Android-side network and device discovery integration.

## Architecture

The application uses a clear frontend/native-backend boundary:

- The **React frontend** renders the dashboard and collects user input.
- The frontend invokes **Tauri commands** to request native operations.
- The **Rust backend** performs network checks and owns database access.
- **SQLite** persists diagnostic results and monitoring sessions locally.

The frontend does not access SQLite directly. Database operations are handled by Rust.

## Android Dashboard

The screenshot is split into three vertically stacked parts to preserve readability in GitHub's README view.

<p align="center">
  <img src="./docs/netscope-dashboard-1.svg" alt="NetScope Android dashboard — top section" width="320" />
</p>
<p align="center">
  <img src="./docs/netscope-dashboard-2.svg" alt="NetScope Android dashboard — middle section" width="320" />
</p>
<p align="center">
  <img src="./docs/netscope-dashboard-3.svg" alt="NetScope Android dashboard — bottom section" width="320" />
</p>

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/)
- [Rust](https://www.rust-lang.org/tools/install)
- [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/)
- For Android development: [Android Studio](https://developer.android.com/studio), Android SDK, and the Android NDK configured for Tauri.

### Install dependencies

From the application directory:

```bash
cd netscope
bun install
```

### Run the web frontend

```bash
bun run dev
```

### Run the Android application

With an Android device or emulator configured:

```bash
bun run tauri android dev
```

### Build the frontend

```bash
bun run build
```

For platform-specific Tauri build and Android setup instructions, see the [Tauri v2 documentation](https://v2.tauri.app/).

## AI-Assisted Development

AI tools were used as development assistants during parts of this project, including technical research, exploring implementation approaches, debugging, and reviewing/refining code.

AI assistance was part of the development workflow; project decisions, integration, verification, and ongoing maintenance remain the developer's responsibility.

## Project Goals

NetScope is also a hands-on learning project. Its goals include:

- Building practical experience with Rust and asynchronous programming.
- Understanding network diagnostics and operating-system networking APIs.
- Designing a maintainable boundary between a TypeScript frontend and native backend.
- Working with local persistence and native mobile integration.
- Improving software architecture, debugging, and engineering practices through iterative development.

## License

No license has been specified yet.
