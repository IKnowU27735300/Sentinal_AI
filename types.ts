export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';

export interface MaintenanceWindow {
  days: DayOfWeek[];
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  timezone: string;
}

export type ServiceType = 'docker' | 'systemd' | 'kubernetes' | 'nginx' | 'postgres' | 'static' | 'custom' | 'vercel' | 'render';

export type CloudProvider = 'vercel' | 'render';

export interface CloudProject {
  id: string;
  name: string;
  provider: CloudProvider;
  url: string;
  framework: string;
  status: 'ready' | 'live' | 'building' | 'suspended' | 'error';
  region: string;
  updatedAt: string;
  healthCheck: string;
  latencyMs: number;
  repo?: string;
  branch?: string;
  isImported?: boolean;
}

export type ServiceHealthStatus = 'healthy' | 'warning' | 'critical' | 'maintenance';

export interface ServiceTelemetry {
  serviceId: string;
  serviceName: string;
  status: ServiceHealthStatus;
  cpuPercent: number;
  memoryMb: number;
  latencyMs: number;
  uptimeSeconds: number;
}

export interface ServiceConfig {
  id: string;
  name: string;
  type: ServiceType;
  details: string; // summary string for quick badge display
  containerName?: string;
  healthCheck?: string;
  host?: string;
  port?: number;
  username?: string;
  status?: ServiceHealthStatus;
  telemetry?: ServiceTelemetry;
}

export interface NotificationConfig {
  channel: 'slack' | 'email' | 'pagerduty';
  destination: string;
  notifyOnWarning: boolean;
}

export interface AutoRemediationConfig {
  restartService: boolean;
  triggerBackup: boolean;
  applyPatches: boolean;
  scaleInstances: boolean;
}

export interface AgentConfiguration {
  projectName?: string;
  maintenanceWindow: MaintenanceWindow;
  services: ServiceConfig[];
  notifications: NotificationConfig;
  autoRemediation: AutoRemediationConfig;
  sshKeyPath: string;
}

export interface ChatMessage {
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: Date;
}

export interface IncidentAlert {
  analysis: {
    observed_issue: string;
    affected_service: string;
    confidence: number;
    is_critical: boolean;
    current_time: string;
    in_maintenance_window: boolean;
  };
  action: {
    type: string;
    reason: string;
    tool_called: string;
    scheduled_for: string | null;
  };
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  serviceName: string;
  actor: 'Sentinel AI' | 'Operator';
  status: 'success' | 'pending' | 'failed';
  details: string;
}

export interface RcaReport {
  summary: string;
  rootCause: string;
  affectedComponent: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  confidence: number;
  suggestedAction: string;
  runbookSteps: string[];
}

export interface EnvironmentInfo {
  id: string;
  name: string;
  region: string;
  provider: 'AWS' | 'GCP' | 'Azure' | 'On-Prem';
  status: 'active' | 'standby' | 'healthy';
  isCurrent?: boolean;
}

export interface ScheduleOptimizationResult {
  recommendedDays: DayOfWeek[];
  recommendedStartTime: string;
  recommendedEndTime: string;
  riskReductionScore: number;
  rationale: string;
  trafficDowntimeImpact: string;
}

export interface DiscoveredServerProfile {
  name: string;
  type: ServiceType;
  host: string;
  port?: number;
  healthCheck: string;
  detectedStack: string;
  latencyMs: number;
  status: 'healthy' | 'warning' | 'unreachable';
  containerName?: string;
  recommendedActions: string[];
  summary: string;
}