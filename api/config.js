export default function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.status(200).json({
    projectName: 'Production-Alpha',
    maintenanceWindow: {
      days: ['Sunday'],
      startTime: '02:00',
      endTime: '05:00',
      timezone: 'Asia/Kolkata',
    },
    services: [
      { id: 'svc-0', name: 'frontend', type: 'nginx', details: 'http://localhost:80/health', healthCheck: 'http://localhost:80/health' },
      { id: 'svc-1', name: 'api', type: 'docker', details: 'myapp-api', containerName: 'myapp-api', healthCheck: 'http://localhost:8000/health' },
      { id: 'svc-2', name: 'database', type: 'postgres', details: 'PostgreSQL 16.2 on port 5432', host: 'localhost', port: 5432, username: 'app_user' },
      { id: 'svc-3', name: 'nextjs-storefront', type: 'vercel', details: 'Vercel Deployment (Next.js 14, iad1)', host: 'nextjs-storefront.vercel.app', healthCheck: 'https://nextjs-storefront.vercel.app/api/health' },
      { id: 'svc-4', name: 'fastapi-backend', type: 'render', details: 'Render Service (Python 3.11 / FastAPI, oregon)', host: 'fastapi-api.onrender.com', healthCheck: 'https://fastapi-api.onrender.com/health' },
    ],
    notifications: {
      channel: 'email',
      destination: 'admin@sentinel-ai.internal',
      notifyOnWarning: true,
    },
    autoRemediation: {
      restartService: true,
      triggerBackup: true,
      applyPatches: false,
      scaleInstances: false,
    },
    sshKeyPath: '',
  });
}
