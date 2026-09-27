import net from 'net';
import { URL } from 'url';

export interface HealthCheckResult {
  healthy: boolean;
  latencyMs: number;
  timestamp: number;
  error?: string;
  details?: Record<string, any>;
}

export interface HealthCheckConfig {
  type: 'http' | 'https' | 'tcp' | 'grpc' | 'postgres' | 'redis' | 'ssh';
  target: string; // URL for HTTP, host:port for TCP, connection string for DB
  timeout?: number; // ms, default 5000
  expectedStatus?: number | number[]; // for HTTP
  path?: string; // HTTP path, default '/health'
  method?: string; // HTTP method, default 'GET'
  headers?: Record<string, string>; // HTTP headers
  // TCP specific
  host?: string;
  port?: number;
  // Postgres specific
  connectionString?: string;
  query?: string;
  // Redis specific
  redisUrl?: string;
}

const DEFAULT_TIMEOUT = 5000;
const DEFAULT_HTTP_PATH = '/health';
const DEFAULT_HTTP_METHOD = 'GET';
const DEFAULT_EXPECTED_STATUS = [200];

export async function performHealthCheck(config: HealthCheckConfig): Promise<HealthCheckResult> {
  const startTime = Date.now();
  const timeout = config.timeout || DEFAULT_TIMEOUT;

  try {
    switch (config.type) {
      case 'http':
      case 'https':
        return await checkHttp(config, timeout);
      case 'tcp':
        return await checkTcp(config, timeout);
      case 'postgres':
        return await checkPostgres(config, timeout);
      case 'redis':
        return await checkRedis(config, timeout);
      case 'grpc':
        return await checkGrpc(config, timeout);
      default:
        return {
          healthy: false,
          latencyMs: Date.now() - startTime,
          timestamp: startTime,
          error: `Unsupported health check type: ${config.type}`,
        };
    }
  } catch (error) {
    return {
      healthy: false,
      latencyMs: Date.now() - startTime,
      timestamp: startTime,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

async function checkHttp(config: HealthCheckConfig, timeout: number): Promise<HealthCheckResult> {
  const startTime = Date.now();
  const url = new URL(config.path || DEFAULT_HTTP_PATH, config.target);
  const expectedStatus = config.expectedStatus || DEFAULT_EXPECTED_STATUS;
  const statuses = Array.isArray(expectedStatus) ? expectedStatus : [expectedStatus];

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url.toString(), {
      method: config.method || DEFAULT_HTTP_METHOD,
      headers: {
        'User-Agent': 'Sentinel-HealthCheck/1.0',
        ...config.headers,
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    const latencyMs = Date.now() - startTime;

    const healthy = statuses.includes(response.status);

    return {
      healthy,
      latencyMs,
      timestamp: startTime,
      error: healthy ? undefined : `HTTP ${response.status}: ${response.statusText}`,
      details: {
        status: response.status,
        statusText: response.statusText,
        url: url.toString(),
        headers: Object.fromEntries(response.headers.entries()),
      },
    };
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      return {
        healthy: false,
        latencyMs: timeout,
        timestamp: startTime,
        error: `Timeout after ${timeout}ms`,
      };
    }
    return {
      healthy: false,
      latencyMs: Date.now() - startTime,
      timestamp: startTime,
      error: error instanceof Error ? error.message : 'HTTP check failed',
    };
  }
}

async function checkTcp(config: HealthCheckConfig, timeout: number): Promise<HealthCheckResult> {
  const startTime = Date.now();
  const host = config.host || new URL(config.target).hostname;
  const port = config.port || parseInt(new URL(config.target).port || '80', 10);

  return new Promise((resolve) => {
    const socket = new net.Socket();
    const timer = setTimeout(() => {
      socket.destroy();
      resolve({
        healthy: false,
        latencyMs: timeout,
        timestamp: startTime,
        error: `TCP connection timeout after ${timeout}ms`,
      });
    }, timeout);

    socket.connect(port, host, () => {
      clearTimeout(timer);
      const latencyMs = Date.now() - startTime;
      socket.destroy();
      resolve({
        healthy: true,
        latencyMs,
        timestamp: startTime,
        details: { host, port },
      });
    });

    socket.on('error', (err) => {
      clearTimeout(timer);
      resolve({
        healthy: false,
        latencyMs: Date.now() - startTime,
        timestamp: startTime,
        error: err.message,
      });
    });
  });
}

async function checkPostgres(config: HealthCheckConfig, timeout: number): Promise<HealthCheckResult> {
  // In production, use pg library: import pg from 'pg'
  // For now, simulate with TCP check to port 5432
  const startTime = Date.now();
  const host = config.host || 'localhost';
  const port = config.port || 5432;

  return new Promise((resolve) => {
    const socket = new net.Socket();
    const timer = setTimeout(() => {
      socket.destroy();
      resolve({
        healthy: false,
        latencyMs: timeout,
        timestamp: startTime,
        error: `PostgreSQL connection timeout after ${timeout}ms`,
      });
    }, timeout);

    socket.connect(port, host, () => {
      clearTimeout(timer);
      const latencyMs = Date.now() - startTime;
      socket.destroy();
      resolve({
        healthy: true,
        latencyMs,
        timestamp: startTime,
        details: { host, port, type: 'postgres' },
      });
    });

    socket.on('error', (err) => {
      clearTimeout(timer);
      resolve({
        healthy: false,
        latencyMs: Date.now() - startTime,
        timestamp: startTime,
        error: err.message,
      });
    });
  });
}

async function checkRedis(config: HealthCheckConfig, timeout: number): Promise<HealthCheckResult> {
  // In production, use ioredis: import Redis from 'ioredis'
  const startTime = Date.now();
  const host = config.host || 'localhost';
  const port = config.port || 6379;

  return new Promise((resolve) => {
    const socket = new net.Socket();
    const timer = setTimeout(() => {
      socket.destroy();
      resolve({
        healthy: false,
        latencyMs: timeout,
        timestamp: startTime,
        error: `Redis connection timeout after ${timeout}ms`,
      });
    }, timeout);

    socket.connect(port, host, () => {
      clearTimeout(timer);
      const latencyMs = Date.now() - startTime;
      socket.destroy();
      resolve({
        healthy: true,
        latencyMs,
        timestamp: startTime,
        details: { host, port, type: 'redis' },
      });
    });

    socket.on('error', (err) => {
      clearTimeout(timer);
      resolve({
        healthy: false,
        latencyMs: Date.now() - startTime,
        timestamp: startTime,
        error: err.message,
      });
    });
  });
}

async function checkGrpc(config: HealthCheckConfig, timeout: number): Promise<HealthCheckResult> {
  // In production, use @grpc/grpc-js with health checking proto
  const startTime = Date.now();
  const host = config.host || new URL(config.target).hostname;
  const port = config.port || parseInt(new URL(config.target).port || '50051', 10);

  return new Promise((resolve) => {
    const socket = new net.Socket();
    const timer = setTimeout(() => {
      socket.destroy();
      resolve({
        healthy: false,
        latencyMs: timeout,
        timestamp: startTime,
        error: `gRPC connection timeout after ${timeout}ms`,
      });
    }, timeout);

    socket.connect(port, host, () => {
      clearTimeout(timer);
      const latencyMs = Date.now() - startTime;
      socket.destroy();
      resolve({
        healthy: true,
        latencyMs,
        timestamp: startTime,
        details: { host, port, type: 'grpc' },
      });
    });

    socket.on('error', (err) => {
      clearTimeout(timer);
      resolve({
        healthy: false,
        latencyMs: Date.now() - startTime,
        timestamp: startTime,
        error: err.message,
      });
    });
  });
}

// Batch health check for multiple services
export async function performBatchHealthCheck(
  configs: HealthCheckConfig[],
  concurrency = 10
): Promise<Map<string, HealthCheckResult>> {
  const results = new Map<string, HealthCheckResult>();
  
  // Process in batches
  for (let i = 0; i < configs.length; i += concurrency) {
    const batch = configs.slice(i, i + concurrency);
    const promises = batch.map(async (config) => {
      const result = await performHealthCheck(config);
      return { key: config.target, result };
    });
    
    const batchResults = await Promise.all(promises);
    for (const { key, result } of batchResults) {
      results.set(key, result);
    }
  }
  
  return results;
}

// Health check scheduler
export class HealthCheckScheduler {
  private intervals: Map<string, NodeJS.Timeout> = new Map();
  private configs: Map<string, HealthCheckConfig> = new Map();
  private callbacks: Map<string, (result: HealthCheckResult) => void> = new Map();

  addCheck(id: string, config: HealthCheckConfig, intervalMs: number, onResult: (result: HealthCheckResult) => void) {
    this.removeCheck(id);
    this.configs.set(id, config);
    this.callbacks.set(id, onResult);

    const interval = setInterval(async () => {
      const config = this.configs.get(id);
      if (config) {
        const result = await performHealthCheck(config);
        const callback = this.callbacks.get(id);
        if (callback) callback(result);
      }
    }, intervalMs);

    this.intervals.set(id, interval);
    // Run immediately
    setTimeout(async () => {
      const config = this.configs.get(id);
      if (config) {
        const result = await performHealthCheck(config);
        const callback = this.callbacks.get(id);
        if (callback) callback(result);
      }
    }, 0);
  }

  removeCheck(id: string) {
    const interval = this.intervals.get(id);
    if (interval) {
      clearInterval(interval);
      this.intervals.delete(id);
    }
    this.configs.delete(id);
    this.callbacks.delete(id);
  }

  stopAll() {
    for (const interval of this.intervals.values()) {
      clearInterval(interval);
    }
    this.intervals.clear();
    this.configs.clear();
    this.callbacks.clear();
  }
}

export const healthCheckScheduler = new HealthCheckScheduler();