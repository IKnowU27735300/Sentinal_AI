import React from 'react';
import { useAppState } from './hooks/useAppState';
import { AppShell } from './components/layout';

export default function App() {
  const {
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
  } = useAppState();

  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = React.useState(false);
  const [activeLogService, setActiveLogService] = React.useState<string | null>(null);
  const [isWebhookModalOpen, setIsWebhookModalOpen] = React.useState(false);
  const [isAddServerModalOpen, setIsAddServerModalOpen] = React.useState(false);
  const [addServerModalTab, setAddServerModalTab] = React.useState<'direct' | 'vercel' | 'render'>('direct');

  const handleServerEnrolled = React.useCallback((updatedConfig: any) => {
    setConfig(updatedConfig);
  }, [setConfig]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white font-sans">
        <div className="flex flex-col items-center gap-4">
          <svg className="animate-spin text-blue-500" width={48} height={48} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
            <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
          </svg>
          <p className="text-gray-300 font-medium">Connecting to Sentinel Agent...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white p-6 font-sans">
        <div className="flex flex-col items-center gap-4 max-w-md text-center p-8 bg-gray-900 rounded-2xl border border-red-500/40 shadow-2xl">
          <svg className="text-red-500" width={48} height={48} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <h2 className="text-2xl font-bold">Connection Failed</h2>
          <p className="text-gray-400 text-sm leading-relaxed">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 rounded-xl font-medium shadow-lg transition"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <AppShell
      currentView={currentView}
      setCurrentView={setCurrentView}
      config={config}
      setConfig={setConfig}
      hasIncident={hasIncident}
      setHasIncident={setHasIncident}
      environments={environments}
      currentEnvId={currentEnvId}
      setCurrentEnvId={setCurrentEnvId}
      isCommandPaletteOpen={isCommandPaletteOpen}
      setIsCommandPaletteOpen={setIsCommandPaletteOpen}
      activeLogService={activeLogService}
      setActiveLogService={setActiveLogService}
      isWebhookModalOpen={isWebhookModalOpen}
      setIsWebhookModalOpen={setIsWebhookModalOpen}
      isAddServerModalOpen={isAddServerModalOpen}
      setIsAddServerModalOpen={setIsAddServerModalOpen}
      addServerModalTab={addServerModalTab}
      setAddServerModalTab={setAddServerModalTab}
      onServerEnrolled={handleServerEnrolled}
    />
  );
}