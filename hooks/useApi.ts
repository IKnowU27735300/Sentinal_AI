import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from './api';
import type { AgentConfiguration, ServiceTelemetry, AuditLogEntry, IncidentAlert, EnvironmentInfo, ScheduleOptimizationResult, DiscoveredServerProfile, CloudProject, RcaReport } from '../types';

export function useConfig() {
  return useQuery({
    queryKey: ['config'],
    queryFn: () => api.get<AgentConfiguration>('/api/config'),
    staleTime: 30000,
  });
}

export function useTelemetry(env?: string) {
  return useQuery({
    queryKey: ['telemetry', env],
    queryFn: () => api.get<{ cluster: any; services: ServiceTelemetry[] }>('/api/telemetry', env ? { env } : {}),
    refetchInterval: 6000,
    staleTime: 5000,
  });
}

export function useAuditLog() {
  return useQuery({
    queryKey: ['audit-log'],
    queryFn: () => api.get<AuditLogEntry[]>('/api/audit-log'),
    staleTime: 10000,
  });
}

export function useIncidents() {
  return useQuery({
    queryKey: ['incidents'],
    queryFn: () => api.get<{ hasIncident: boolean; incident?: IncidentAlert }>('/api/incidents'),
    refetchInterval: 10000,
    staleTime: 5000,
  });
}

export function useEnvironments() {
  return useQuery({
    queryKey: ['environments'],
    queryFn: () => api.get<EnvironmentInfo[]>('/api/environments'),
    staleTime: 60000,
  });
}

export function useScheduleOptimization() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ currentWindow, services }: { currentWindow: any; services: any[] }) =>
      api.post<ScheduleOptimizationResult>('/api/optimize-schedule', { currentWindow, services }),
    onSuccess: (data) => {
      queryClient.setQueryData(['schedule-optimization'], data);
    },
  });
}

export function useDiscoverServer() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ target, customName }: { target: string; customName?: string }) =>
      api.post<{ discovered: boolean; profile: DiscoveredServerProfile }>('/api/discover-server', { target, customName }),
  });

  const reset = () => {
    mutation.reset();
    queryClient.removeQueries({ queryKey: ['discover-server'] });
  };

  return { ...mutation, reset };
}

export function useEnrollServer() {
  return useMutation({
    mutationFn: (profile: DiscoveredServerProfile) =>
      api.post<{ success: boolean; config: AgentConfiguration }>('/api/enroll-server', { profile }),
  });
}

export function useCloudImport(provider: 'vercel' | 'render') {
  const queryClient = useQueryClient();

  const connectMutation = useMutation({
    mutationFn: ({ apiKey, isDemo }: { apiKey?: string; isDemo?: boolean }) =>
      api.post<{ connected: boolean; accountName: string; isDemo: boolean }>('/api/cloud-import/connect', {
        provider,
        apiKey,
        isDemo,
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(['cloud-import', provider, 'connection'], data);
    },
  });

  const projectsQuery = useQuery({
    queryKey: ['cloud-import', provider, 'projects'],
    queryFn: () => api.get<{ projects: CloudProject[] }>(`/api/cloud-import/projects`, {
      provider,
      ...(connectMutation.data?.isDemo ? { isDemo: 'true' } : { apiKey: '' }),
    }),
    enabled: connectMutation.data?.connected === true,
    staleTime: 30000,
  });

  const importMutation = useMutation({
    mutationFn: (project: CloudProject) =>
      api.post<{ success: boolean; config: AgentConfiguration }>('/api/cloud-import/import', { project }),
    onSuccess: (_, project) => {
      queryClient.setQueryData(['cloud-import', provider, 'projects'], (old: any) =>
        old?.projects?.map((p: CloudProject) =>
          p.id === project.id ? { ...p, isImported: true } : p
        )
      );
    },
  });

  const disconnect = () => {
    connectMutation.reset();
    queryClient.removeQueries({ queryKey: ['cloud-import', provider] });
  };

  return {
    connected: connectMutation.data?.connected ?? false,
    account: connectMutation.data?.accountName ?? '',
    projects: projectsQuery.data?.projects ?? [],
    loading: connectMutation.isPending || projectsQuery.isLoading,
    error: connectMutation.error?.message ?? projectsQuery.error?.message ?? null,
    connect: connectMutation.mutateAsync,
    disconnect,
    importProject: importMutation.mutateAsync,
    isImporting: importMutation.isPending,
  };
}

export function useLogAnalysis() {
  return useMutation({
    mutationFn: ({ serviceName, logs }: { serviceName: string; logs: string[] }) =>
      api.post<RcaReport>('/api/analyze-logs', { serviceName, logs }),
  });
}

export function useRemediation() {
  return useMutation({
    mutationFn: ({ action, serviceName }: { action: string; serviceName: string }) =>
      api.post<{ success: boolean; message: string }>('/api/remediate', { action, serviceName }),
  });
}

export function useChat() {
  return useMutation({
    mutationFn: ({ prompt, history, currentConfig }: { prompt: string; history: any[]; currentConfig: AgentConfiguration }) =>
      api.post<{ text: string }>('/api/chat', { prompt, history, currentConfig }),
  });
}

export function useWebhookTest() {
  return useMutation({
    mutationFn: ({ channel, destination }: { channel: string; destination: string }) =>
      api.post<{ success: boolean; latencyMs: number; message: string }>('/api/webhooks/test', {
        channel,
        destination,
        incidentTitle: "Service 'api' health check failed (503 Service Unavailable)",
      }),
  });
}

export function useSaveConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (config: AgentConfiguration) =>
      api.post<{ success: boolean; config: AgentConfiguration }>('/api/config', config),
    onSuccess: (data) => {
      queryClient.setQueryData(['config'], data.config);
    },
  });
}