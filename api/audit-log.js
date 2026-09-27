export default function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.status(200).json([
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
      action: 'Container Health Check',
      serviceName: 'api',
      actor: 'Sentinel AI',
      status: 'success',
      details: 'HTTP health check returned 200. Container active.',
    },
    {
      id: 'aud-3',
      timestamp: new Date(Date.now() - 900000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      action: 'Automated Diagnostic Scan',
      serviceName: 'database',
      actor: 'Sentinel AI',
      status: 'success',
      details: 'Connection pool metrics nominal. No deadlocks detected.',
    },
  ]);
}
