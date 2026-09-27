import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = process.env.SENTINEL_DB_PATH || path.join(__dirname, 'sentinel.db');

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema(db);
  }
  return db;
}

function initSchema(db: Database.Database) {
  // Audit logs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      action TEXT NOT NULL,
      service_name TEXT NOT NULL,
      actor TEXT NOT NULL,
      status TEXT NOT NULL,
      details TEXT,
      metadata TEXT,
      created_at INTEGER DEFAULT (strftime('%s', 'now'))
    );
    CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_service ON audit_logs(service_name);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor);
  `);

  // Telemetry history table
  db.exec(`
    CREATE TABLE IF NOT EXISTS telemetry_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp INTEGER NOT NULL,
      environment TEXT NOT NULL,
      cluster_cpu REAL,
      cluster_memory_mb INTEGER,
      total_memory_mb INTEGER,
      active_nodes INTEGER,
      incident_count INTEGER,
      service_id TEXT,
      service_name TEXT,
      service_status TEXT,
      service_cpu REAL,
      service_memory_mb INTEGER,
      service_latency_ms INTEGER,
      service_uptime_seconds INTEGER,
      created_at INTEGER DEFAULT (strftime('%s', 'now'))
    );
    CREATE INDEX IF NOT EXISTS idx_telemetry_timestamp ON telemetry_history(timestamp);
    CREATE INDEX IF NOT EXISTS idx_telemetry_env ON telemetry_history(environment);
    CREATE INDEX IF NOT EXISTS idx_telemetry_service ON telemetry_history(service_name);
  `);

  // Webhook delivery table
  db.exec(`
    CREATE TABLE IF NOT EXISTS webhook_deliveries (
      id TEXT PRIMARY KEY,
      channel TEXT NOT NULL,
      destination TEXT NOT NULL,
      payload TEXT NOT NULL,
      status TEXT NOT NULL,
      attempts INTEGER DEFAULT 0,
      max_attempts INTEGER DEFAULT 3,
      last_error TEXT,
      next_retry_at INTEGER,
      delivered_at INTEGER,
      created_at INTEGER DEFAULT (strftime('%s', 'now'))
    );
    CREATE INDEX IF NOT EXISTS idx_webhook_status ON webhook_deliveries(status);
    CREATE INDEX IF NOT EXISTS idx_webhook_next_retry ON webhook_deliveries(next_retry_at);
  `);

  // Incidents table
  db.exec(`
    CREATE TABLE IF NOT EXISTS incidents (
      id TEXT PRIMARY KEY,
      analysis TEXT NOT NULL,
      action TEXT NOT NULL,
      status TEXT DEFAULT 'open',
      acknowledged_by TEXT,
      acknowledged_at INTEGER,
      resolved_by TEXT,
      resolved_at INTEGER,
      created_at INTEGER DEFAULT (strftime('%s', 'now'))
    );
    CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
    CREATE INDEX IF NOT EXISTS idx_incidents_created ON incidents(created_at);
  `);

  // Config versions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS config_versions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      config_yaml TEXT NOT NULL,
      config_json TEXT NOT NULL,
      deployed_by TEXT,
      message TEXT,
      created_at INTEGER DEFAULT (strftime('%s', 'now'))
    );
  `);

  // User preferences table
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_preferences (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at INTEGER DEFAULT (strftime('%s', 'now'))
    );
  `);

  // Migration: add metadata column if missing
  try {
    db.exec(`ALTER TABLE audit_logs ADD COLUMN metadata TEXT;`);
  } catch {
    // Column already exists
  }
}

export function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}

// Audit Log Functions
export interface AuditLogRow {
  id: string;
  timestamp: string;
  action: string;
  service_name: string;
  actor: string;
  status: string;
  details?: string;
  metadata?: string;
  created_at: number;
}

export function insertAuditLog(log: Omit<AuditLogRow, 'created_at'>) {
  const stmt = getDb().prepare(`
    INSERT INTO audit_logs (id, timestamp, action, service_name, actor, status, details, metadata)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(log.id, log.timestamp, log.action, log.service_name, log.actor, log.status, log.details || null, log.metadata || null);
}

export function getAuditLogs(limit = 100, offset = 0): AuditLogRow[] {
  const stmt = getDb().prepare(`
    SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ? OFFSET ?
  `);
  return stmt.all(limit, offset) as AuditLogRow[];
}

export function getAuditLogsByService(serviceName: string, limit = 50): AuditLogRow[] {
  const stmt = getDb().prepare(`
    SELECT * FROM audit_logs WHERE service_name = ? ORDER BY created_at DESC LIMIT ?
  `);
  return stmt.all(serviceName, limit) as AuditLogRow[];
}

// Telemetry Functions
export interface TelemetryRow {
  id: number;
  timestamp: number;
  environment: string;
  cluster_cpu: number | null;
  cluster_memory_mb: number | null;
  total_memory_mb: number | null;
  active_nodes: number | null;
  incident_count: number | null;
  service_id: string | null;
  service_name: string | null;
  service_status: string | null;
  service_cpu: number | null;
  service_memory_mb: number | null;
  service_latency_ms: number | null;
  service_uptime_seconds: number | null;
  created_at: number;
}

export function insertTelemetrySnapshot(data: {
  timestamp: number;
  environment: string;
  cluster: { averageCpu: number; usedMemoryMb: number; totalMemoryMb: number; activeNodes: number; incidentCount: number };
  services: Array<{ serviceId: string; serviceName: string; status: string; cpuPercent: number; memoryMb: number; latencyMs: number; uptimeSeconds: number }>;
}) {
  const db = getDb();
  const insert = db.prepare(`
    INSERT INTO telemetry_history (
      timestamp, environment, cluster_cpu, cluster_memory_mb, total_memory_mb, active_nodes, incident_count,
      service_id, service_name, service_status, service_cpu, service_memory_mb, service_latency_ms, service_uptime_seconds
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const tx = db.transaction(() => {
    for (const svc of data.services) {
      insert.run(
        data.timestamp,
        data.environment,
        data.cluster.averageCpu,
        data.cluster.usedMemoryMb,
        data.cluster.totalMemoryMb,
        data.cluster.activeNodes,
        data.cluster.incidentCount,
        svc.serviceId,
        svc.serviceName,
        svc.status,
        svc.cpuPercent,
        svc.memoryMb,
        svc.latencyMs,
        svc.uptimeSeconds
      );
    }
  });
  tx();
}

export function getTelemetryHistory(environment: string, hours = 24): TelemetryRow[] {
  const since = Date.now() - hours * 60 * 60 * 1000;
  const stmt = getDb().prepare(`
    SELECT * FROM telemetry_history 
    WHERE environment = ? AND timestamp > ? 
    ORDER BY timestamp ASC
  `);
  return stmt.all(environment, since) as TelemetryRow[];
}

export function getLatestTelemetry(environment: string): TelemetryRow[] {
  const stmt = getDb().prepare(`
    SELECT * FROM telemetry_history 
    WHERE environment = ? 
    ORDER BY timestamp DESC 
    LIMIT 100
  `);
  return stmt.all(environment) as TelemetryRow[];
}

// Webhook Delivery Functions
export interface WebhookDeliveryRow {
  id: string;
  channel: string;
  destination: string;
  payload: string;
  status: 'pending' | 'delivered' | 'failed' | 'dead_letter';
  attempts: number;
  max_attempts: number;
  last_error: string | null;
  next_retry_at: number | null;
  delivered_at: number | null;
  created_at: number;
}

export function createWebhookDelivery(delivery: Omit<WebhookDeliveryRow, 'created_at'>) {
  const stmt = getDb().prepare(`
    INSERT INTO webhook_deliveries (id, channel, destination, payload, status, attempts, max_attempts, last_error, next_retry_at, delivered_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    delivery.id,
    delivery.channel,
    delivery.destination,
    delivery.payload,
    delivery.status,
    delivery.attempts,
    delivery.max_attempts,
    delivery.last_error || null,
    delivery.next_retry_at || null,
    delivery.delivered_at || null
  );
}

export function getPendingWebhooks(): WebhookDeliveryRow[] {
  const now = Date.now();
  const stmt = getDb().prepare(`
    SELECT * FROM webhook_deliveries 
    WHERE status = 'pending' AND (next_retry_at IS NULL OR next_retry_at <= ?)
    ORDER BY created_at ASC
  `);
  return stmt.all(now) as WebhookDeliveryRow[];
}

export function updateWebhookAttempt(id: string, attempts: number, error?: string, nextRetry?: number) {
  const stmt = getDb().prepare(`
    UPDATE webhook_deliveries 
    SET attempts = ?, last_error = ?, next_retry_at = ?
    WHERE id = ?
  `);
  stmt.run(attempts, error || null, nextRetry || null, id);
}

export function markWebhookDelivered(id: string) {
  const stmt = getDb().prepare(`
    UPDATE webhook_deliveries 
    SET status = 'delivered', delivered_at = ?
    WHERE id = ?
  `);
  stmt.run(Date.now(), id);
}

export function markWebhookDeadLetter(id: string, error: string) {
  const stmt = getDb().prepare(`
    UPDATE webhook_deliveries 
    SET status = 'dead_letter', last_error = ?
    WHERE id = ?
  `);
  stmt.run(error, id);
}

// Incident Functions
export interface IncidentRow {
  id: string;
  analysis: string;
  action: string;
  status: string;
  acknowledged_by: string | null;
  acknowledged_at: number | null;
  resolved_by: string | null;
  resolved_at: number | null;
  created_at: number;
}

export function createIncident(incident: Omit<IncidentRow, 'created_at'>) {
  const stmt = getDb().prepare(`
    INSERT INTO incidents (id, analysis, action, status, acknowledged_by, acknowledged_at, resolved_by, resolved_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    incident.id,
    incident.analysis,
    incident.action,
    incident.status,
    incident.acknowledged_by || null,
    incident.acknowledged_at || null,
    incident.resolved_by || null,
    incident.resolved_at || null
  );
}

export function getIncidents(status?: string): IncidentRow[] {
  let query = 'SELECT * FROM incidents';
  const params: (string | number)[] = [];
  if (status) {
    query += ' WHERE status = ?';
    params.push(status);
  }
  query += ' ORDER BY created_at DESC';
  const stmt = getDb().prepare(query);
  return stmt.all(...params) as IncidentRow[];
}

export function updateIncidentStatus(id: string, status: string, user?: string) {
  const now = Date.now();
  let query = 'UPDATE incidents SET status = ?';
  const params: (string | number)[] = [status];
  
  if (status === 'acknowledged' && user) {
    query += ', acknowledged_by = ?, acknowledged_at = ?';
    params.push(user, now);
  } else if (status === 'resolved' && user) {
    query += ', resolved_by = ?, resolved_at = ?';
    params.push(user, now);
  }
  
  query += ' WHERE id = ?';
  params.push(id);
  
  const stmt = getDb().prepare(query);
  stmt.run(...params);
}

// Config Version Functions
export function saveConfigVersion(configYaml: string, configJson: string, deployedBy: string, message: string) {
  const stmt = getDb().prepare(`
    INSERT INTO config_versions (config_yaml, config_json, deployed_by, message)
    VALUES (?, ?, ?, ?)
  `);
  stmt.run(configYaml, configJson, deployedBy, message);
}

export function getConfigVersions(limit = 10): Array<{ id: number; config_yaml: string; config_json: string; deployed_by: string; message: string; created_at: number }> {
  const stmt = getDb().prepare(`
    SELECT * FROM config_versions ORDER BY created_at DESC LIMIT ?
  `);
  return stmt.all(limit) as Array<{ id: number; config_yaml: string; config_json: string; deployed_by: string; message: string; created_at: number }>;
}

// User Preferences
export function setPreference(key: string, value: string) {
  const stmt = getDb().prepare(`
    INSERT INTO user_preferences (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = ?, updated_at = ?
  `);
  stmt.run(key, value, value, Date.now());
}

export function getPreference(key: string): string | null {
  const stmt = getDb().prepare(`SELECT value FROM user_preferences WHERE key = ?`);
  const row = stmt.get(key) as { value: string } | undefined;
  return row?.value || null;
}

export function getAllPreferences(): Record<string, string> {
  const stmt = getDb().prepare(`SELECT key, value FROM user_preferences`);
  const rows = stmt.all() as Array<{ key: string; value: string }>;
  return Object.fromEntries(rows.map(r => [r.key, r.value]));
}