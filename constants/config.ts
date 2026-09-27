import type { AgentConfiguration } from '../types';

export const INITIAL_CONFIG: AgentConfiguration = {
  projectName: 'Production-Alpha',
  maintenanceWindow: {
    days: ['Sunday'],
    startTime: '02:00',
    endTime: '05:00',
    timezone: 'Asia/Kolkata',
  },
  services: [
    {
      id: 'svc-0',
      name: 'frontend',
      type: 'nginx',
      details: 'http://localhost:80/health',
      healthCheck: 'http://localhost:80/health',
    },
    {
      id: 'svc-1',
      name: 'api',
      type: 'docker',
      details: 'myapp-api',
      containerName: 'myapp-api',
      healthCheck: 'http://localhost:8000/health',
    },
    {
      id: 'svc-2',
      name: 'database',
      type: 'postgres',
      details: 'PostgreSQL 16.2 on port 5432',
      host: 'localhost',
      port: 5432,
      username: 'app_user',
    },
    {
      id: 'svc-3',
      name: 'nextjs-storefront',
      type: 'vercel',
      details: 'Vercel Deployment (Next.js 14, iad1)',
      host: 'nextjs-storefront.vercel.app',
      healthCheck: 'https://nextjs-storefront.vercel.app/api/health',
    },
    {
      id: 'svc-4',
      name: 'fastapi-backend',
      type: 'render',
      details: 'Render Service (Python 3.11 / FastAPI, oregon)',
      host: 'fastapi-api.onrender.com',
      healthCheck: 'https://fastapi-api.onrender.com/health',
    },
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
};

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export type DayOfWeek = typeof DAYS[number];

export const SERVICE_TYPES = [
  { value: 'docker', label: 'Docker Container' },
  { value: 'nginx', label: 'Nginx Web Server' },
  { value: 'postgres', label: 'PostgreSQL Database' },
  { value: 'vercel', label: 'Vercel Deployment (Next.js/Edge)' },
  { value: 'render', label: 'Render Service (Python/Node/DB)' },
  { value: 'systemd', label: 'Systemd Service' },
  { value: 'kubernetes', label: 'K8s Pod / Deployment' },
  { value: 'static', label: 'Static Host' },
  { value: 'custom', label: 'Custom Service' },
] as const;

export const NOTIFICATION_CHANNELS = [
  { value: 'slack', label: 'Slack Webhook URL' },
  { value: 'email', label: 'Email Address' },
  { value: 'pagerduty', label: 'PagerDuty Integration Key' },
] as const;

export const TIMEZONES = [
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
  { value: 'America/New_York', label: 'America/New_York (EST/EDT)' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles (PST/PDT)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'Europe/Berlin', label: 'Europe/Berlin (CET)' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (JST)' },
] as const;

export const AUTO_REMEDIATION_ACTIONS = [
  { key: 'restartService', label: 'Restart Crashed Containers / Services' },
  { key: 'triggerBackup', label: 'Trigger Automated System Backups' },
  { key: 'applyPatches', label: 'Apply OS Security Hotfixes' },
  { key: 'scaleInstances', label: 'Auto-Scale Server Instances' },
] as const;