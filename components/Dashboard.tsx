import React, { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Activity, ShieldAlert, CheckCircle, Clock, Download, AlertTriangle, RefreshCw, Server, Terminal, ArrowRight, Zap, Plus, Sparkles } from 'lucide-react';
import { useTelemetry, useAuditLog, useIncidents } from '../hooks';
import { Button, Card, CardContent, Badge, StatusIndicator } from '../components/ui';
import type { AgentConfiguration, IncidentAlert, AuditLogEntry, ServiceTelemetry } from '../types';

interface DashboardProps {
  config: AgentConfiguration;
  onInspectLogs: (serviceName: string) => void;
  onNavigateToTopology: () => void;
  onOpenAddServer: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  config,
  onInspectLogs,
  onNavigateToTopology,
  onOpenAddServer,
}) => {
  const { data: telemetry, isLoading: telemetryLoading } = useTelemetry();
  const { data: auditLogs = [], isLoading: auditLoading } = useAuditLog();
  const { data: incidentData, isLoading: incidentLoading } = useIncidents();

  const [incident, setIncident] = React.useState<IncidentAlert | null>(null);
  const [incidentDismissed, setIncidentDismissed] = React.useState(false);

  React.useEffect(() => {
    if (incidentData?.hasIncident && incidentData.incident) {
      setIncident(incidentData.incident);
    }
  }, [incidentData]);

  const chartData = useMemo(() => {
    const startStr = config.maintenanceWindow?.startTime || '02:00';
    const endStr = config.maintenanceWindow?.endTime || '05:00';

    const startHour = parseInt(startStr.split(':')[0], 10) || 2;
    const endHour = parseInt(endStr.split(':')[0], 10) || 5;

    return Array.from({ length: 24 }, (_, h) => {
      const timeStr = `${h.toString().padStart(2, '0')}:00`;

      let inWindow = false;
      if (startHour <= endHour) {
        inWindow = h >= startHour && h < endHour;
      } else {
        inWindow = h >= startHour || h < endHour;
      }

      let baseLoad = 20;
      if (h >= 9 && h <= 18) {
        baseLoad = 65 + Math.sin((h - 9) / 9 * Math.PI) * 20;
      } else if (h >= 19 && h <= 23) {
        baseLoad = 40;
      } else {
        baseLoad = 15;
      }

      return {
        time: timeStr,
        load: Math.round(baseLoad),
        maintenance: inWindow ? 100 : 0,
      };
    });
  }, [config.maintenanceWindow?.startTime, config.maintenanceWindow?.endTime]);

  const yamlPreview = useMemo(() => {
    const allowed = [];
    if (config.autoRemediation?.restartService) allowed.push('"restart_service"');
    if (config.autoRemediation?.triggerBackup) allowed.push('"trigger_backup"');
    if (config.autoRemediation?.applyPatches) allowed.push('"apply_patches"');
    if (config.autoRemediation?.scaleInstances) allowed.push('"scale_instances"');

    const servicesYaml = (config.services || []).map(s => {
      let lines = `  - name: "${s.name}"\n    type: "${s.type}"`;
      if (s.containerName) lines += `\n    container_name: "${s.containerName}"`;
      if (s.healthCheck) lines += `\n    health_check: "${s.healthCheck}"`;
      if (s.host) lines += `\n    host: "${s.host}"`;
      if (s.port) lines += `\n    port: ${s.port}`;
      if (s.username) lines += `\n    username: "${s.username}"`;
      if (!s.containerName && !s.healthCheck && !s.host && s.details) {
        lines += `\n    details: "${s.details}"`;
      }
      return lines;
    }).join('\n');

    return `
project_name: "${config.projectName || 'My App'}"
server_timezone: "${config.maintenanceWindow?.timezone || 'UTC'}"

maintenance_window:
  days: [${(config.maintenanceWindow?.days || []).map(d => `"${d}"`).join(', ')}]
  start_time: "${config.maintenanceWindow?.startTime || '00:00'}"
  end_time: "${config.maintenanceWindow?.endTime || '00:00'}"

services:
${servicesYaml || '  []'}

notifications:
  method: "${config.notifications?.channel || 'email'}"
  contact: "${config.notifications?.destination || ''}"
  notify_on_warning: ${Boolean(config.notifications?.notifyOnWarning)}

security:
  allow_auto_remediation: ${allowed.length > 0}
  allowed_actions: [${allowed.join(', ')}]
  ssh_key_path: "${config.sshKeyPath || ''}"
`.trim();
  }, [config]);

  const handleDownloadYaml = () => {
    const blob = new Blob([yamlPreview], { type: 'text/yaml;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'server-config.yaml');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const allowedActionsCount = Object.values(config.autoRemediation || {}).filter(Boolean).length;
  const daysFormatted = (config.maintenanceWindow?.days || []).join(', ') || 'No days configured';
  const clusterCpu = telemetry?.cluster?.averageCpu ?? 42;
  const incidentCount = telemetry?.cluster?.incidentCount ?? 0;

  if (telemetryLoading || auditLoading || incidentLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-4">
          <svg className="animate-spin text-blue-500" width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
            <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
          </svg>
          <p className="text-gray-400 text-sm">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Active Incident Banner */}
      {incident && !incidentDismissed && (
        <Card variant="outlined" className="border-red-500/60 bg-red-950/30">
          <CardContent className="pt-0">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-red-600/30 text-red-400 rounded-xl border border-red-500/40 mt-1">
                  <AlertTriangle size={24} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="danger" size="sm">Critical Incident</Badge>
                    <span className="text-xs text-red-300">
                      Target: <strong>{incident.analysis.affected_service}</strong> (Confidence: {Math.round(incident.analysis.confidence * 100)}%)
                    </span>
                  </div>
                  <h4 className="text-base font-semibold text-white mt-1">{incident.analysis.observed_issue}</h4>
                  <p className="text-xs text-gray-300 mt-1">
                    Remediation: <span className="text-red-200">{incident.action.reason}</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Terminal size={14} className="text-blue-400" />}
                  onClick={() => onInspectLogs(incident.analysis.affected_service)}
                >
                  View Crash Logs
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    fetch('/api/remediate', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ action: 'Emergency Container Restart', serviceName: incident.analysis.affected_service }),
                    }).then(() => alert(`Remediation executed on ${incident.analysis.affected_service}`));
                  }}
                >
                  Execute Emergency Restart
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setIncidentDismissed(true)}>Dismiss</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top Real-time Metrics & Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="bg-blue-900/40 p-3.5 rounded-xl text-blue-400 border border-blue-800/50">
                  <Server size={24} />
                </div>
                <div>
                  <p className="text-gray-400 text-xs uppercase font-medium">Monitored Services</p>
                  <p className="text-2xl font-bold text-white mt-0.5">{config.services.length}</p>
                  <p className="text-xs text-blue-400 mt-0.5">Tracked by Sentinel</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" icon={<Plus size={18} />} onClick={onOpenAddServer} aria-label="Auto-Add Server" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-0">
            <div className="flex items-center gap-4">
              <div className="bg-green-900/40 p-3.5 rounded-xl text-green-400 border border-green-800/50">
                <CheckCircle size={24} />
              </div>
              <div>
                <p className="text-gray-400 text-xs uppercase font-medium">Cluster CPU</p>
                <p className="text-2xl font-bold text-white mt-0.5">{clusterCpu}%</p>
                <p className="text-xs text-green-400 mt-0.5">Real-time load</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-0">
            <div className="flex items-center gap-4">
              <div className="bg-purple-900/40 p-3.5 rounded-xl text-purple-400 border border-purple-800/50">
                <Clock size={24} />
              </div>
              <div>
                <p className="text-gray-400 text-xs uppercase font-medium">Next Window</p>
                <p className="text-xl font-bold text-white mt-0.5">{config.maintenanceWindow?.startTime || '00:00'} - {config.maintenanceWindow?.endTime || '00:00'}</p>
                <p className="text-xs text-purple-400 truncate max-w-[140px]" title={daysFormatted}>{daysFormatted}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-0">
            <div className="flex items-center gap-4">
              <div className="bg-amber-900/40 p-3.5 rounded-xl text-amber-400 border border-amber-800/50">
                <ShieldAlert size={24} />
              </div>
              <div>
                <p className="text-gray-400 text-xs uppercase font-medium">Remediation Rules</p>
                <p className="text-xl font-bold text-white mt-0.5">{allowedActionsCount} / 4</p>
                <p className="text-xs text-amber-400 mt-0.5">Actions authorized</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Charts and Actions Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Dynamic Chart Section */}
        <Card className="lg:col-span-2">
          <CardContent className="pt-0">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold flex items-center gap-2 text-white">
                <Activity className="text-blue-400" size={20} />
                24-Hour Projected Load vs. Maintenance Window
              </h3>
              <div className="flex items-center gap-2">
                <Button
                  variant="success"
                  size="sm"
                  icon={<Sparkles size={13} />}
                  onClick={onOpenAddServer}
                >
                  Auto-Add Server
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<ArrowRight size={12} />}
                  onClick={onNavigateToTopology}
                >
                  Topology
                </Button>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="time" stroke="#9ca3af" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#9ca3af" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', color: '#fff', borderRadius: '12px' }}
                  />
                  <Line type="monotone" dataKey="load" stroke="#3b82f6" strokeWidth={2.5} dot={false} name="Server Load %" />
                  <Line type="step" dataKey="maintenance" stroke="#10b981" strokeWidth={2} strokeDasharray="4 4" dot={false} name="Maintenance Window (Active)" />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="flex items-center justify-between text-xs text-gray-400 mt-3 pt-3 border-t border-gray-700/80">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-blue-500 inline-block"></span> Projected Load %
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 border-t-2 border-dashed border-emerald-400 inline-block"></span> Active Maintenance Window
                </span>
              </div>
              <span>Configured: {config.maintenanceWindow?.startTime} to {config.maintenanceWindow?.endTime}</span>
            </div>
          </CardContent>
        </Card>

        {/* Live YAML Preview Section */}
        <Card>
          <CardContent className="pt-0">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">Live YAML Configuration</h3>
              <span className="text-xs text-gray-400 font-mono">server-config.yaml</span>
            </div>
            <div className="bg-gray-950 p-4 rounded-xl flex-1 overflow-auto border border-gray-700 font-mono text-xs text-emerald-400 leading-relaxed shadow-inner max-h-[300px]">
              <pre className="whitespace-pre">{yamlPreview}</pre>
            </div>
            <Button
              onClick={handleDownloadYaml}
              className="mt-4 w-full"
              icon={<Download size={16} />}
            >
              Download YAML File
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Live DevOps Activity & Audit Feed */}
      <Card>
        <CardContent className="pt-0">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <Zap className="text-amber-400" size={20} />
              <h3 className="text-base font-bold text-white">Live DevOps Activity & Remediation Trail</h3>
            </div>
            <span className="text-xs text-gray-400">Streaming live audit logs</span>
          </div>

          <div className="divide-y divide-gray-700/80">
            {auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-3">
                  <StatusIndicator status={log.status === 'success' ? 'healthy' : log.status === 'failed' ? 'critical' : 'warning'} size="sm" />
                  <span className="font-mono text-gray-400">{log.timestamp}</span>
                  <span className="font-semibold text-white">{log.action}</span>
                  <span className="text-gray-400 font-mono bg-gray-900 px-2 py-0.5 rounded border border-gray-700">{log.serviceName}</span>
                  <span className="text-gray-300 hidden md:inline">{log.details}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500 font-medium">{log.actor}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Terminal size={14} />}
                    onClick={() => onInspectLogs(log.serviceName)}
                    aria-label="Inspect Logs"
                  />
                </div>
              </div>
            ))}
            {auditLogs.length === 0 && (
              <div className="py-8 text-center text-gray-500 text-sm">No audit logs available</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};