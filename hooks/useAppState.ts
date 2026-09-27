import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type { AgentConfiguration, EnvironmentInfo, View } from '../types';
import { INITIAL_CONFIG } from '../constants/config';
import { MOCK_ENVIRONMENTS } from '../mocks';

export function useAppState() {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [config, setConfigState] = useState<AgentConfiguration>(INITIAL_CONFIG);
  const [hasIncident, setHasIncident] = useState(false);
  const [environments, setEnvironments] = useState<EnvironmentInfo[]>(MOCK_ENVIRONMENTS);
  const [currentEnvId, setCurrentEnvId] = useState('prod-alpha');
  const [isDemoMode, setIsDemoMode] = useState(false);

  const configQuery = useQuery({
    queryKey: ['config'],
    queryFn: async () => {
      try {
        return await api.get<AgentConfiguration>('/api/config');
      } catch (err) {
        setIsDemoMode(true);
        return INITIAL_CONFIG;
      }
    },
    staleTime: 30000,
  });

  const environmentsQuery = useQuery({
    queryKey: ['environments'],
    queryFn: async () => {
      try {
        return await api.get<EnvironmentInfo[]>('/api/environments');
      } catch (err) {
        setIsDemoMode(true);
        return MOCK_ENVIRONMENTS;
      }
    },
    staleTime: 60000,
  });

  const incidentsQuery = useQuery({
    queryKey: ['incidents'],
    queryFn: async () => {
      try {
        return await api.get<{ hasIncident: boolean; incident?: any }>('/api/incidents');
      } catch {
        return { hasIncident: false };
      }
    },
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

  const loading = configQuery.isLoading && !isDemoMode;
  const error = '';

  return {
    currentView,
    setCurrentView,
    config,
    setConfig,
    loading,
    error,
    isDemoMode,
    setIsDemoMode,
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