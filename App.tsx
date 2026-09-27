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
    isDemoMode,
    setIsDemoMode,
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

  if (error && !isDemoMode) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white p-6 font-sans">
        <div className="flex flex-col items-center gap-4 max-w-md text-center p-8 bg-gray-900 rounded-2xl border border-red-500/40 shadow-2xl">
          <svg className="text-red-500" width={48} height={48} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" cy="8" x2="12" y2="12" />
            <line x1="12" cy="16" x2="12.01" y2="16" />
          </svg>
          <h2 className="text-2xl font-bold">Connection Notice</h2>
          <p className="text-gray-400 text-sm leading-relaxed">{error}</p>
          <div className="flex flex-col sm:flex-row gap-3 w-full mt-2">
            <button
              onClick={() => setIsDemoMode(true)}
              className="flex-1 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 rounded-xl font-medium shadow-lg transition"
            >
              Explore in Demo Mode
            </button>
            <button
              onClick={() => window.location.reload()}
              className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 rounded-xl font-medium shadow-lg transition"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {isDemoMode && (
        <div className="bg-gradient-to-r from-blue-950 via-indigo-950 to-slate-900 border-b border-indigo-500/30 px-6 py-2 text-xs text-indigo-200 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-semibold text-white">Sentinel Demo Simulation</span>
            <span className="text-gray-400 hidden sm:inline">— Running with simulated live cluster data. Connect backend agent (`npm run server`) or set `VITE_API_BASE_URL` for live telemetry.</span>
          </div>
        </div>
      )}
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
    </>
  );
}