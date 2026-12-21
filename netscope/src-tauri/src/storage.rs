
use rusqlite::{params, Connection};
use serde::Serialize;
use std::path::Path;
use std::sync::Mutex;

pub struct Database {
    connection: Mutex<Connection>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MonitorSessionItem {
    pub id: i64,
    pub host: String,
    pub port: u16,
    pub started_at: String,
    pub ended_at: Option<String>,
    pub total_samples: i64,
    pub successful_samples: i64,
    pub failed_samples: i64,
    pub average_latency_ms: Option<f64>,
    pub packet_loss: f64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TcpHistoryItem {
    pub id: i64,
    pub host: String,
    pub port: u16,
    pub latency_ms: f64,
    pub created_at: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DnsHistoryItem {
    pub id: i64,
    pub domain: String,
    pub addresses: Vec<String>,
    pub created_at: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HttpHistoryItem {
    pub id: i64,
    pub url: String,
    pub status: u16,
    pub latency_ms: f64,
    pub content_length: Option<i64>,
    pub server: Option<String>,
    pub final_url: String,
    pub created_at: String,
}

impl Database {

    pub fn new(path: &Path) -> Result<Self, rusqlite::Error> {
        let connection = Connection::open(path)?;

        connection.execute_batch(
            "
            PRAGMA foreign_keys = ON;

            CREATE TABLE IF NOT EXISTS tcp_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                host TEXT NOT NULL,
                port INTEGER NOT NULL,
                latency_ms REAL NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS dns_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                domain TEXT NOT NULL,
                addresses TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS http_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                url TEXT NOT NULL,
                status INTEGER NOT NULL,
                latency_ms REAL NOT NULL,
                content_length INTEGER,
                server TEXT,
                final_url TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS monitor_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                host TEXT NOT NULL,
                port INTEGER NOT NULL,
                started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                ended_at TEXT
            );

            CREATE TABLE IF NOT EXISTS monitor_samples (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id INTEGER NOT NULL,
                latency_ms REAL,
                success INTEGER NOT NULL,
                checked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (session_id)
                    REFERENCES monitor_sessions(id)
                    ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_tcp_history_created
                ON tcp_history(created_at);

            CREATE INDEX IF NOT EXISTS idx_dns_history_created
                ON dns_history(created_at);

            CREATE INDEX IF NOT EXISTS idx_http_history_created
                ON http_history(created_at);

            CREATE INDEX IF NOT EXISTS idx_monitor_samples_session
                ON monitor_samples(session_id);
            ",
        )?;

        Ok(Self {
            connection: Mutex::new(connection),
        })
    }

    pub fn save_tcp_result(
        &self,
        host: &str,
        port: u16,
        latency_ms: f64,
    ) -> Result<(), String> {
        let connection = self
            .connection
            .lock()
            .map_err(|error| error.to_string())?;

        connection
            .execute(
                "INSERT INTO tcp_history (host, port, latency_ms) VALUES (?1, ?2, ?3)",
                params![host, port, latency_ms],
            )
            .map_err(|error| error.to_string())?;

        Ok(())
    }

    pub fn get_tcp_history(
        &self,
        limit: u32,
    ) -> Result<Vec<TcpHistoryItem>, String> {
        let connection = self
            .connection
            .lock()
            .map_err(|error| error.to_string())?;

        let mut statement = connection
            .prepare(
                "SELECT id, host, port, latency_ms, created_at
                 FROM tcp_history
                 ORDER BY id DESC
                 LIMIT ?1",
            )
            .map_err(|error| error.to_string())?;

        let rows = statement
            .query_map(params![limit], |row| {
                Ok(TcpHistoryItem {
                    id: row.get(0)?,
                    host: row.get(1)?,
                    port: row.get(2)?,
                    latency_ms: row.get(3)?,
                    created_at: row.get(4)?,
                })
            })
            .map_err(|error| error.to_string())?;

        rows.collect::<Result<Vec<_>, _>>()
            .map_err(|error| error.to_string())
    }


    pub fn save_dns_result(
        &self,
        domain: &str,
        addresses: &[String],
    ) -> Result<(), String> {
        let connection = self.connection.lock().map_err(|e| e.to_string())?;
        let addresses_json =
            serde_json::to_string(addresses).map_err(|e| e.to_string())?;

        connection
            .execute(
                "INSERT INTO dns_history (domain, addresses) VALUES (?1, ?2)",
                params![domain, addresses_json],
            )
            .map_err(|e| e.to_string())?;

        Ok(())
    }

    pub fn get_dns_history(
        &self,
        limit: u32,
    ) -> Result<Vec<DnsHistoryItem>, String> {
        let connection = self.connection.lock().map_err(|e| e.to_string())?;

        let mut statement = connection
            .prepare(
                "SELECT id, domain, addresses, created_at
                FROM dns_history ORDER BY id DESC LIMIT ?1",
            )
            .map_err(|e| e.to_string())?;

        let rows = statement
            .query_map(params![limit], |row| {
                let addresses_json: String = row.get(2)?;

                let addresses = serde_json::from_str(&addresses_json)
                    .map_err(|e| {
                        rusqlite::Error::FromSqlConversionFailure(
                            2,
                            rusqlite::types::Type::Text,
                            Box::new(e),
                        )
                    })?;

                Ok(DnsHistoryItem {
                    id: row.get(0)?,
                    domain: row.get(1)?,
                    addresses,
                    created_at: row.get(3)?,
                })
            })
            .map_err(|e| e.to_string())?;

        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn save_http_result(
        &self,
        url: &str,
        status: u16,
        latency_ms: f64,
        content_length: Option<u64>,
        server: Option<&str>,
        final_url: &str,
    ) -> Result<(), String> {
        let connection = self.connection.lock().map_err(|e| e.to_string())?;

        let content_length = content_length
            .map(i64::try_from)
            .transpose()
            .map_err(|e| e.to_string())?;

        connection
            .execute(
                "INSERT INTO http_history
                (url, status, latency_ms, content_length, server, final_url)
                VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                params![
                    url,
                    status,
                    latency_ms,
                    content_length,
                    server,
                    final_url
                ],
            )
            .map_err(|e| e.to_string())?;

        Ok(())
    }

    pub fn get_http_history(
        &self,
        limit: u32,
    ) -> Result<Vec<HttpHistoryItem>, String> {
        let connection = self.connection.lock().map_err(|e| e.to_string())?;

        let mut statement = connection
            .prepare(
                "SELECT id, url, status, latency_ms, content_length,
                        server, final_url, created_at
                FROM http_history ORDER BY id DESC LIMIT ?1",
            )
            .map_err(|e| e.to_string())?;

        let rows = statement
            .query_map(params![limit], |row| {
                Ok(HttpHistoryItem {
                    id: row.get(0)?,
                    url: row.get(1)?,
                    status: row.get(2)?,
                    latency_ms: row.get(3)?,
                    content_length: row.get(4)?,
                    server: row.get(5)?,
                    final_url: row.get(6)?,
                    created_at: row.get(7)?,
                })
            })
            .map_err(|e| e.to_string())?;

        rows.collect::<Result<Vec<_>, _>>().map_err(|e| e.to_string())
    }

    pub fn start_monitor_session(
        &self,
        host: &str,
        port: u16,
    ) -> Result<i64, String> {
        let connection = self.connection.lock().map_err(|e| e.to_string())?;

        connection
            .execute(
                "INSERT INTO monitor_sessions (host, port) VALUES (?1, ?2)",
                params![host, port],
            )
            .map_err(|e| e.to_string())?;

        Ok(connection.last_insert_rowid())
    }

    pub fn save_monitor_sample(
        &self,
        session_id: i64,
        latency_ms: Option<f64>,
    ) -> Result<(), String> {
        let connection = self.connection.lock().map_err(|e| e.to_string())?;

        let success = i64::from(latency_ms.is_some());

        connection
            .execute(
                "INSERT INTO monitor_samples
                (session_id, latency_ms, success)
                VALUES (?1, ?2, ?3)",
                params![session_id, latency_ms, success],
            )
            .map_err(|e| e.to_string())?;

        Ok(())
    }

    pub fn end_monitor_session(&self, session_id: i64) -> Result<(), String> {
        let connection = self.connection.lock().map_err(|e| e.to_string())?;

        connection
            .execute(
                "UPDATE monitor_sessions
                SET ended_at = CURRENT_TIMESTAMP
                WHERE id = ?1 AND ended_at IS NULL",
                params![session_id],
            )
            .map_err(|e| e.to_string())?;

        Ok(())
    }

    pub fn close_unfinished_sessions(&self) -> Result<usize, String> {
        let connection = self.connection.lock().map_err(|e| e.to_string())?;

        let affected = connection
            .execute(
                "UPDATE monitor_sessions
                SET ended_at = CURRENT_TIMESTAMP
                WHERE ended_at IS NULL",
                [],
            )
            .map_err(|e| e.to_string())?;

        Ok(affected)
    }

    pub fn get_monitor_history(
        &self,
        limit: u32,
    ) -> Result<Vec<MonitorSessionItem>, String> {
        let connection = self.connection.lock().map_err(|e| e.to_string())?;

        let mut statement = connection
            .prepare(
                "SELECT
                    s.id,
                    s.host,
                    s.port,
                    s.started_at,
                    s.ended_at,
                    COUNT(m.id),
                    COALESCE(SUM(m.success), 0),
                    COUNT(m.id) - COALESCE(SUM(m.success), 0),
                    AVG(CASE WHEN m.success = 1 THEN m.latency_ms END)
                FROM monitor_sessions s
                LEFT JOIN monitor_samples m ON m.session_id = s.id
                GROUP BY s.id
                ORDER BY s.id DESC
                LIMIT ?1",
            )
            .map_err(|e| e.to_string())?;

        let rows = statement
            .query_map(params![limit], |row| {
                let total_samples: i64 = row.get(5)?;
                let successful_samples: i64 = row.get(6)?;
                let failed_samples: i64 = row.get(7)?;

                let packet_loss = if total_samples > 0 {
                    failed_samples as f64 / total_samples as f64 * 100.0
                } else {
                    0.0
                };

                Ok(MonitorSessionItem {
                    id: row.get(0)?,
                    host: row.get(1)?,
                    port: row.get(2)?,
                    started_at: row.get(3)?,
                    ended_at: row.get(4)?,
                    total_samples,
                    successful_samples,
                    failed_samples,
                    average_latency_ms: row.get(8)?,
                    packet_loss,
                })
            })
            .map_err(|e| e.to_string())?;

        rows.collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())
    }

    pub fn clear_monitor_history(&self) -> Result<(), String> {
    let mut connection = self.connection.lock().map_err(|e| e.to_string())?;

    let transaction = connection
        .transaction()
        .map_err(|e| e.to_string())?;

    transaction
        .execute("DELETE FROM monitor_sessions", [])
        .map_err(|e| e.to_string())?;

    transaction
        .execute("DELETE FROM sqlite_sequence WHERE name = 'monitor_sessions'", [])
        .map_err(|e| e.to_string())?;

    transaction
        .execute("DELETE FROM sqlite_sequence WHERE name = 'monitor_samples'", [])
        .map_err(|e| e.to_string())?;

    transaction.commit().map_err(|e| e.to_string())?;

    Ok(())
}

}
