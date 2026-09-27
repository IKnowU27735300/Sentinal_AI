import React, { useState, useEffect } from 'react';
import { AgentConfiguration, DayOfWeek, ServiceConfig, ServiceType } from '../types';
import { Plus, Trash2, Save, ShieldCheck, Clock, Bell, Server, CheckCircle2, AlertCircle, Loader2, Sparkles, ArrowRight } from 'lucide-react';
import { Button, Card, CardContent, CardHeader, CardTitle, CardDescription, Input, Select, Checkbox, Badge } from '../components/ui';
import { DAYS, SERVICE_TYPES, NOTIFICATION_CHANNELS, TIMEZONES, AUTO_REMEDIATION_ACTIONS } from '../constants/config';
import { useSaveConfig } from '../hooks';

interface ConfigFormProps {
  config: AgentConfiguration;
  onUpdate: (newConfig: AgentConfiguration) => void;
  onOpenAutoDiscover?: () => void;
}

export const ConfigForm: React.FC<ConfigFormProps> = ({ config, onUpdate, onOpenAutoDiscover }) => {
  const [localConfig, setLocalConfig] = useState<AgentConfiguration>(config);
  const [newServiceName, setNewServiceName] = useState('');
  const [newServiceType, setNewServiceType] = useState<ServiceType>('docker');
  const [newServiceDetails, setNewServiceDetails] = useState('');
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const saveConfigMutation = useSaveConfig();

  const handleSave = async () => {
    try {
      const result = await saveConfigMutation.mutateAsync(localConfig);
      onUpdate(result.config || localConfig);
      setStatusMessage({ type: 'success', text: 'Configuration deployed and written to server-config.yaml successfully!' });
    } catch (err: any) {
      console.error('Deploy error:', err);
      setStatusMessage({ type: 'error', text: err.message || 'Failed to deploy configuration to agent backend' });
    }
    setTimeout(() => setStatusMessage(null), 5000);
  };

  useEffect(() => {
    setLocalConfig(config);
  }, [config]);

  const toggleDay = (day: DayOfWeek) => {
    const currentDays = localConfig.maintenanceWindow?.days || [];
    const newDays = currentDays.includes(day)
      ? currentDays.filter(d => d !== day)
      : [...currentDays, day];

    setLocalConfig({
      ...localConfig,
      maintenanceWindow: { ...localConfig.maintenanceWindow, days: newDays },
    });
  };

  const addService = () => {
    if (!newServiceName.trim()) return;

    const newService: ServiceConfig = {
      id: `svc-${Date.now()}`,
      name: newServiceName.trim(),
      type: newServiceType,
      details: newServiceDetails.trim() || 'Active',
    };

    if (newServiceType === 'docker') {
      newService.containerName = newServiceDetails.trim();
    } else if (newServiceDetails.startsWith('http')) {
      newService.healthCheck = newServiceDetails.trim();
    } else if (newServiceDetails.includes(':')) {
      const [h, p] = newServiceDetails.split(':');
      newService.host = h;
      newService.port = parseInt(p, 10) || undefined;
    }

    setLocalConfig({
      ...localConfig,
      services: [...localConfig.services, newService],
    });
    setNewServiceName('');
    setNewServiceDetails('');
  };

  const removeService = (id: string) => {
    setLocalConfig({
      ...localConfig,
      services: localConfig.services.filter(s => s.id !== id),
    });
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto pb-32">
      {/* Toast Notification Banner */}
      {statusMessage && (
        <Badge
          variant={statusMessage.type === 'success' ? 'success' : 'danger'}
          className="w-full justify-center text-sm p-3"
        >
          {statusMessage.type === 'success' ? <CheckCircle2 size={20} className="mr-2" /> : <AlertCircle size={20} className="mr-2" />}
          {statusMessage.text}
        </Badge>
      )}

      {/* Auto-Discover AI Shortcut Banner */}
      {onOpenAutoDiscover && (
        <Card variant="outlined" className="border-blue-500/50 bg-gradient-to-r from-blue-950/80 via-indigo-950/60 to-purple-950/80">
          <CardContent className="pt-0">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="p-3 bg-blue-600/30 text-blue-400 rounded-xl border border-blue-500/40">
                  <Sparkles size={24} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Want Sentinel to auto-detect your server?</h3>
                  <p className="text-xs text-gray-300 mt-0.5">
                    Just paste your server URL or IP address. Sentinel probes the tech stack and auto-generates the configuration for you.
                  </p>
                </div>
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={<ArrowRight size={15} />}
                onClick={onOpenAutoDiscover}
              >
                Auto-Discover Server
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Project Identity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <Server className="text-blue-400" />
            Project & Environment
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            label="Project Identifier"
            placeholder="e.g. Production-Alpha"
            value={localConfig.projectName || ''}
            onChange={(e) => setLocalConfig({ ...localConfig, projectName: e.target.value })}
          />
        </CardContent>
      </Card>

      {/* Maintenance Window Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <Clock className="text-blue-400" />
            1. Maintenance Window
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Allowed Days</label>
            <div className="flex flex-wrap gap-2">
              {DAYS.map(day => (
                <Button
                  key={day}
                  variant={(localConfig.maintenanceWindow?.days || []).includes(day) ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => toggleDay(day)}
                >
                  {day}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            <Input
              label="Start Time (24h)"
              type="time"
              value={localConfig.maintenanceWindow?.startTime || '00:00'}
              onChange={(e) => setLocalConfig({
                ...localConfig,
                maintenanceWindow: { ...localConfig.maintenanceWindow, startTime: e.target.value },
              })}
            />
            <Input
              label="End Time (24h)"
              type="time"
              value={localConfig.maintenanceWindow?.endTime || '00:00'}
              onChange={(e) => setLocalConfig({
                ...localConfig,
                maintenanceWindow: { ...localConfig.maintenanceWindow, endTime: e.target.value },
              })}
            />
            <Select
              label="Server Timezone"
              value={localConfig.maintenanceWindow?.timezone || 'UTC'}
              onChange={(e) => setLocalConfig({
                ...localConfig,
                maintenanceWindow: { ...localConfig.maintenanceWindow, timezone: e.target.value },
              })}
              options={TIMEZONES}
            />
          </div>
        </CardContent>
      </Card>

      {/* Managed Services Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <Server className="text-emerald-400" />
            2. Managed Infrastructure Services
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end bg-gray-900 p-4 rounded-xl border border-gray-700/80">
            <div className="md:col-span-3">
              <Input
                label="Service Identifier"
                placeholder="e.g. api-server"
                value={newServiceName}
                onChange={(e) => setNewServiceName(e.target.value)}
              />
            </div>
            <div className="md:col-span-3">
              <Select
                label="Service Type"
                value={newServiceType}
                onChange={(e) => setNewServiceType(e.target.value as ServiceType)}
                options={SERVICE_TYPES}
              />
            </div>
            <div className="md:col-span-5">
              <Input
                label="Details (Container Name, Host:Port, or URL)"
                placeholder="e.g. production-api or http://localhost:8000/health"
                value={newServiceDetails}
                onChange={(e) => setNewServiceDetails(e.target.value)}
              />
            </div>
            <div className="md:col-span-1">
              <Button
                variant="success"
                icon={<Plus size={18} />}
                onClick={addService}
                disabled={!newServiceName.trim()}
                className="w-full h-full"
                aria-label="Add Service"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {localConfig.services.length === 0 && (
              <p className="text-gray-400 text-sm text-center italic py-4">No services configured yet. Add your first service above.</p>
            )}
            {localConfig.services.map(service => (
              <div key={service.id} className="flex items-center justify-between bg-gray-900/60 p-3.5 rounded-xl border border-gray-700/80 hover:border-gray-600 transition">
                <div>
                  <div className="font-semibold text-white flex items-center gap-2">
                    {service.name}
                    <Badge variant="outline" size="sm">{service.type}</Badge>
                  </div>
                  <div className="text-xs text-gray-400 mt-1 font-mono">
                    {service.containerName ? `container: ${service.containerName} ` : ''}
                    {service.healthCheck ? `check: ${service.healthCheck} ` : ''}
                    {service.host ? `host: ${service.host}${service.port ? `:${service.port}` : ''} ` : ''}
                    {!service.containerName && !service.healthCheck && !service.host ? service.details : ''}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 size={18} />}
                  onClick={() => removeService(service.id)}
                  aria-label="Remove Service"
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Notifications Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <Bell className="text-amber-400" />
            3. Incident Notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Select
              label="Notification Channel"
              value={localConfig.notifications?.channel || 'email'}
              onChange={(e) => setLocalConfig({
                ...localConfig,
                notifications: { ...localConfig.notifications, channel: e.target.value as any },
              })}
              options={NOTIFICATION_CHANNELS}
            />
            <Input
              label={`Destination (${localConfig.notifications?.channel === 'email' ? 'Email' : 'Webhook / Key'})`}
              placeholder={localConfig.notifications?.channel === 'email' ? 'devops-alerts@example.com' : 'https://hooks.slack.com/services/...'}
              value={localConfig.notifications?.destination || ''}
              onChange={(e) => setLocalConfig({
                ...localConfig,
                notifications: { ...localConfig.notifications, destination: e.target.value },
              })}
            />
          </div>
          <Checkbox
            label="Notify on Non-Critical Warnings (e.g. high load before critical failure)"
            checked={localConfig.notifications?.notifyOnWarning !== false}
            onChange={(e) => setLocalConfig({
              ...localConfig,
              notifications: { ...localConfig.notifications, notifyOnWarning: e.target.checked },
            })}
          />
        </CardContent>
      </Card>

      {/* Security & Access Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <ShieldCheck className="text-purple-400" />
            4. Permissions & Auto-Remediation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            label="SSH Private Key Path / Cloud IAM Role ARN"
            placeholder="/home/agent/.ssh/id_rsa_sentinel or arn:aws:iam::..."
            value={localConfig.sshKeyPath || ''}
            onChange={(e) => setLocalConfig({ ...localConfig, sshKeyPath: e.target.value })}
          />
          <p className="text-xs text-gray-400">The agent uses this credential when executing commands on remote server hosts.</p>

          <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">Authorized Auto-Remediation Tasks</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {AUTO_REMEDIATION_ACTIONS.map((action) => (
              <Checkbox
                key={action.key}
                label={action.label}
                checked={Boolean((localConfig.autoRemediation as any)?.[action.key])}
                onChange={(e) => setLocalConfig({
                  ...localConfig,
                  autoRemediation: { ...localConfig.autoRemediation, [action.key]: e.target.checked },
                })}
              />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Floating Deploy Button */}
      <div className="fixed bottom-6 right-6 z-20">
        <Button
          variant="primary"
          size="lg"
          icon={saveConfigMutation.isPending ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
          onClick={handleSave}
          disabled={saveConfigMutation.isPending}
        >
          {saveConfigMutation.isPending ? 'Deploying...' : 'Deploy Configuration'}
        </Button>
      </div>
    </div>
  );
};