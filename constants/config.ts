import type { AgentConfiguration } from '../types';

export const INITIAL_CONFIG: AgentConfiguration = {
  projectName: 'Production-Alpha',
  maintenanceWindow: {
    days: ['Sunday'],
    startTime: '02:00',
    endTime: '05:00',
    timezone: 'Asia/Kolkata',
  },
  services: [],
  notifications: {
    channel: 'email',
    destination: '',
    notifyOnWarning: false,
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