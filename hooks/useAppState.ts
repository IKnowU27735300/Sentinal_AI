import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type { AgentConfiguration, EnvironmentInfo, View } from '../types';
import { INITIAL_CONFIG } from '../constants/config';

export function useAppState() {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [config, setConfigState] = useState<AgentConfiguration>(INITIAL_CONFIG);
  const [hasIncident, setHasIncident] = useState(false);
  const [environments, setEnvironments] = useState<EnvironmentInfo[]>([]);
  const [currentEnvId, setCurrentEnvId] = useState('prod-alpha');

  const configQuery = useQuery({
    queryKey: ['config'],
    queryFn: () => api.get<AgentConfiguration>('/api/config'),
    staleTime: 30000,
  });

  const environmentsQuery = useQuery({
    queryKey: ['environments'],
    queryFn: () => api.get<EnvironmentInfo[]>('/api/environments'),
    staleTime: 60000,
  });

  const incidentsQuery = useQuery({
    queryKey: ['incidents'],
    queryFn: () => api.get<{ hasIncident: boolean; incident?: any }>('/api/incidents'),
    refetchInterval: 10000,
    staleTime: 5000,
  });

  // Sync config from query
  if (configQuery.data) {
    setConfigState(configQuery.data);
  }

  // Sync environments from query
  if (environmentsQuery.data) {
    setEnvironments(environmentsQuery.data);
  }

  // Sync incidents from query
  if (incidentsQuery.data?.hasIncident) {
    setHasIncident(true);
  }

  const setConfig = useCallback((newConfig: AgentConfiguration) => {
    setConfigState(newConfig);
  }, []);

  const refreshAll = useCallback(async () => {
    // Queries will auto-refetch
  }, []);

  const loading = configQuery.isLoading || environmentsQuery.isLoading;
  const error = configQuery.error?.message || environmentsQuery.error?.message || '';

  return {
    currentView,
    setCurrentView,
    config,
    setConfig,
    loading,
    error,
    hasIncident,
    setHasIncident,
    environments,
    currentEnvId,
    setCurrentEnvId,
    refreshAll,
    // Expose query states for components that need them
    configQuery,
    environmentsQuery,
    incidentsQuery,
  };
}