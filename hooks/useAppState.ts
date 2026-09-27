import { useState, useCallback, useEffect } from 'react';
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
  const [userDemoMode, setUserDemoMode] = useState(false);

  const configQuery = useQuery({
    queryKey: ['config'],
    queryFn: async () => {
      try {
        return await api.get<AgentConfiguration>('/api/config');
      } catch (err) {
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

  // Safely sync config when query data changes
  useEffect(() => {
    if (configQuery.data) {
      setConfigState(configQuery.data);
    }
  }, [configQuery.data]);

  // Safely sync environments when query data changes
  useEffect(() => {
    if (environmentsQuery.data) {
      setEnvironments(environmentsQuery.data);
    }
  }, [environmentsQuery.data]);

  // Safely sync incidents when query data changes
  useEffect(() => {
    if (incidentsQuery.data?.hasIncident !== undefined) {
      setHasIncident(incidentsQuery.data.hasIncident);
    }
  }, [incidentsQuery.data?.hasIncident]);

  const setConfig = useCallback((newConfig: AgentConfiguration) => {
    setConfigState(newConfig);
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([
      configQuery.refetch(),
      environmentsQuery.refetch(),
      incidentsQuery.refetch(),
    ]);
  }, [configQuery, environmentsQuery, incidentsQuery]);

  const isDemoMode = userDemoMode || Boolean(configQuery.isError || environmentsQuery.isError || configQuery.data === INITIAL_CONFIG);
  const loading = configQuery.isLoading && !isDemoMode && environments.length === 0;
  const error = '';

  return {
    currentView,
    setCurrentView,
    config,
    setConfig,
    loading,
    error,
    isDemoMode,
    setIsDemoMode: setUserDemoMode,
    hasIncident,
    setHasIncident,
    environments,
    currentEnvId,
    setCurrentEnvId,
    refreshAll,
    configQuery,
    environmentsQuery,
    incidentsQuery,
  };
}