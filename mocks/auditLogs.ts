import type { AuditLogEntry } from '../types';

export const MOCK_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-1',
    timestamp: new Date(Date.now() - 3600000 * 2).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    action: 'Service Health Check',
    serviceName: 'frontend',
    actor: 'Sentinel AI',
    status: 'success',
    details: 'Nginx health endpoint responded with 200 OK (latency: 4ms)',
  },
  {
    id: 'aud-2',
    timestamp: new Date(Date.now() - 1800000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    action: 'Container Health Check Failure',
    serviceName: 'api',
    actor: 'Sentinel AI',
    status: 'failed',
    details: 'HTTP health check returned 503. Connection to postgres:5432 timed out.',
  },
  {
    id: 'aud-3',
    timestamp: new Date(Date.now() - 900000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    action: 'Escalation Alert',
    serviceName: 'api',
    actor: 'Sentinel AI',
    status: 'pending',
    details: 'Emergency action requested: outside maintenance window. Awaiting operator confirmation.',
  },
];