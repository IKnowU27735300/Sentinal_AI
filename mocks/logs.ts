import type { ServiceTelemetry } from '../types';

export const SERVICE_LOG_TEMPLATES: Record<string, string[]> = {
  api: [
    '[{time}] [info] [server.ts] Starting Production API Server v2.4.1 on port 8000',
    '[{time}] [info] [database.ts] Initializing connection pool with max_connections=20',
    '[{time}] [info] [routes.ts] Registered 42 endpoints with rate limiter active',
    '[{time}] [warn] [database.ts] Connection acquisition latency exceeded 1500ms',
    '[{time}] [error] [database.ts] Connection to postgres:5432 timed out after 5000ms',
    '[{time}] [error] [worker.ts] UnhandledPromiseRejection: PoolExhaustedError: Timeout waiting for client from pool',
    '[{time}] [error] [health.ts] Health check endpoint /health returned 503 Service Unavailable',
    '[{time}] [fatal] [watchdog.ts] Service \'api\' health check failed 3 consecutive times. Process unresponsive.',
  ],
  database: [
    '[{time}] [info] [postgres] PostgreSQL 16.2 database server ready for client connections',
    '[{time}] [info] [postgres] checkpoint starting: time',
    '[{time}] [warn] [postgres] connection limit reached for user \'app_user\' (active: 100/100)',
    '[{time}] [warn] [postgres] high memory consumption on vacuum worker process (PID 4118)',
    '[{time}] [info] [postgres] automatic vacuuming running on table \'transactions\'',
  ],
  default: [
    '[{time}] [info] [nginx] 127.0.0.1 - - "GET /health HTTP/1.1" 200 15 "-" "Sentinel-Agent/1.0"',
    '[{time}] [info] [nginx] 192.168.1.45 - - "GET /api/v1/status HTTP/1.1" 200 423',
    '[{time}] [info] [nginx] upstream server response time: 0.003s',
    '[{time}] [warn] [nginx] 502 Bad Gateway while connecting to upstream \'myapp-api:8000\'',
    '[{time}] [info] [nginx] 127.0.0.1 - - "GET /health HTTP/1.1" 200 15',
  ],
};

export function generateMockLogs(serviceName: string): string[] {
  const template = SERVICE_LOG_TEMPLATES[serviceName] || SERVICE_LOG_TEMPLATES.default;
  const now = new Date();
  const time = (offsetSec: number) =>
    new Date(now.getTime() - offsetSec * 1000).toISOString().slice(11, 19);

  return template.map((line, idx) => {
    const offsets = serviceName === 'api' ? [120, 115, 100, 75, 50, 35, 20, 10] :
                    serviceName === 'database' ? [180, 140, 110, 70, 20] :
                    [150, 120, 90, 45, 10];
    return line.replace('{time}', time(offsets[idx] || 0));
  });
}

export function generateMockTelemetry(services: any[], env: string): { cluster: any; services: ServiceTelemetry[] } {
  const isStaging = env === 'staging-eu';
  const isDR = env === 'dr-us-west';

  const secondOffset = Math.sin(Date.now() / 5000);
  let clusterCpu = Math.round(42 + secondOffset * 15);
  let clusterMemory = Math.round(5120 + secondOffset * 350);

  if (isStaging) {
    clusterCpu = 18;
    clusterMemory = 2048;
  } else if (isDR) {
    clusterCpu = 6;
    clusterMemory = 1024;
  }

  const serviceTelemetry = services.map((s, idx) => {
    const isApi = s.name === 'api';
    const isDb = s.name === 'database';
    const isVercel = s.type === 'vercel';
    const isRender = s.type === 'render';

    let status: ServiceTelemetry['status'] = 'healthy';
    let cpu = Math.round(18 + Math.random() * 15);
    let mem = Math.round(256 + idx * 128 + Math.random() * 50);
    let latency = Math.round(4 + Math.random() * 8);

    if (isStaging || isDR) {
      status = 'healthy';
      cpu = 15;
      latency = 12;
    } else if (isApi) {
      status = 'critical';
      cpu = 94;
      mem = 1420;
      latency = 5200;
    } else if (isDb) {
      status = 'warning';
      cpu = 48;
      mem = 2048;
      latency = 45;
    } else if (isVercel) {
      status = 'healthy';
      cpu = Math.round(8 + Math.random() * 6);
      mem = 128;
      latency = Math.round(18 + Math.random() * 12);
    } else if (isRender) {
      status = 'healthy';
      cpu = Math.round(14 + Math.random() * 10);
      mem = 384;
      latency = Math.round(24 + Math.random() * 14);
    }

    return {
      serviceId: `svc-${idx}`,
      serviceName: s.name,
      status,
      cpuPercent: cpu,
      memoryMb: mem,
      latencyMs: latency,
      uptimeSeconds: (isApi && !isStaging && !isDR) ? 312 : 86400 * 14 + idx * 3600,
    };
  });

  return {
    cluster: {
      averageCpu: clusterCpu,
      usedMemoryMb: clusterMemory,
      totalMemoryMb: 16384,
      activeNodes: services.length,
      incidentCount: serviceTelemetry.filter(s => s.status === 'critical').length,
    },
    services: serviceTelemetry,
  };
}