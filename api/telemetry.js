export default function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  const secondOffset = Math.sin(Date.now() / 5000);
  const clusterCpu = Math.round(42 + secondOffset * 15);
  const clusterMemory = Math.round(5120 + secondOffset * 350);

  res.status(200).json({
    cluster: { averageCpu: clusterCpu, memoryUsageMb: clusterMemory, totalNodes: 6, healthyNodes: 6 },
    services: [
      { serviceName: 'frontend', cpuPercent: Math.round(25 + secondOffset * 8), memoryMb: 512, status: 'healthy', restartCount: 0, uptimeSeconds: 86400 },
      { serviceName: 'api', cpuPercent: Math.round(68 + secondOffset * 20), memoryMb: 1420, status: 'healthy', restartCount: 1, uptimeSeconds: 43200 },
      { serviceName: 'database', cpuPercent: Math.round(45 + secondOffset * 10), memoryMb: 2048, status: 'healthy', restartCount: 0, uptimeSeconds: 172800 },
      { serviceName: 'nextjs-storefront', cpuPercent: Math.round(15 + secondOffset * 5), memoryMb: 256, status: 'healthy', restartCount: 0, uptimeSeconds: 259200 },
      { serviceName: 'fastapi-backend', cpuPercent: Math.round(38 + secondOffset * 12), memoryMb: 768, status: 'healthy', restartCount: 0, uptimeSeconds: 129600 },
    ],
  });
}
