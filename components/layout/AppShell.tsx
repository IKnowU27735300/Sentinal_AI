import React from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { CommandPalette } from '../CommandPalette';
import { LogViewerDrawer } from '../LogViewerDrawer';
import { WebhookTesterModal } from '../WebhookTesterModal';
import { AddServerWizardModal } from '../AddServerWizardModal';
import { Dashboard } from '../Dashboard';
import { TopologyMap } from '../TopologyMap';
import { ScheduleCalendar } from '../ScheduleCalendar';
import { ConfigForm } from '../ConfigForm';
import { AgentChat } from '../AgentChat';
import type { AgentConfiguration, EnvironmentInfo, View } from '../types';

interface AppShellProps {
  currentView: View;
  setCurrentView: (view: View) => void;
  config: AgentConfiguration;
  setConfig: (config: AgentConfiguration) => void;
  hasIncident: boolean;
  setHasIncident: (hasIncident: boolean) => void;
  environments: EnvironmentInfo[];
  currentEnvId: string;
  setCurrentEnvId: (id: string) => void;
  isCommandPaletteOpen: boolean;
  setIsCommandPaletteOpen: (open: boolean) => void;
  activeLogService: string | null;
  setActiveLogService: (service: string | null) => void;
  isWebhookModalOpen: boolean;
  setIsWebhookModalOpen: (open: boolean) => void;
  isAddServerModalOpen: boolean;
  setIsAddServerModalOpen: (open: boolean) => void;
  addServerModalTab: 'direct' | 'vercel' | 'render';
  setAddServerModalTab: (tab: 'direct' | 'vercel' | 'render') => void;
  onServerEnrolled: (config: AgentConfiguration) => void;
}

function renderView(view: View, props: {
  config: AgentConfiguration;
  setConfig: (config: AgentConfiguration) => void;
  onInspectLogs: (service: string) => void;
  onNavigateToTopology: () => void;
  onOpenAddServer: () => void;
}) {
  switch (view) {
    case 'dashboard':
      return <Dashboard {...props} />;
    case 'topology':
      return <TopologyMap config={props.config} onInspectLogs={props.onInspectLogs} />;
    case 'calendar':
      return <ScheduleCalendar config={props.config} onUpdateConfig={props.setConfig} />;
    case 'config':
      return <ConfigForm config={props.config} onUpdate={props.setConfig} onOpenAutoDiscover={props.onOpenAddServer} />;
    case 'chat':
      return <AgentChat config={props.config} />;
    default:
      return null;
  }
}

export const AppShell: React.FC<AppShellProps> = ({
  currentView,
  setCurrentView,
  config,
  setConfig,
  hasIncident,
  setHasIncident,
  environments,
  currentEnvId,
  setCurrentEnvId,
  isCommandPaletteOpen,
  setIsCommandPaletteOpen,
  activeLogService,
  setActiveLogService,
  isWebhookModalOpen,
  setIsWebhookModalOpen,
  isAddServerModalOpen,
  setIsAddServerModalOpen,
  addServerModalTab,
  setAddServerModalTab,
  onServerEnrolled,
}) => {
  const handleOpenAddServer = (tab: 'direct' | 'vercel' | 'render' = 'direct') => {
    setAddServerModalTab(tab);
    setIsAddServerModalOpen(true);
  };

  const handleEnvChange = (id: string) => {
    setCurrentEnvId(id);
  };

  const handleOpenCommandPalette = () => setIsCommandPaletteOpen(true);
  const handleOpenWebhookModal = () => setIsWebhookModalOpen(true);
  const handleInspectLogs = (service: string) => setActiveLogService(service);
  const handleNavigateToTopology = () => setCurrentView('topology');

  const viewProps = {
    config,
    setConfig,
    onInspectLogs: handleInspectLogs,
    onNavigateToTopology: handleNavigateToTopology,
    onOpenAddServer: () => handleOpenAddServer('direct'),
  };

  return (
    <div className="min-h-screen flex bg-slate-950 text-gray-100 font-sans">
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onNavigate={setCurrentView}
        onInspectLogs={handleInspectLogs}
        onOpenAddServer={handleOpenAddServer}
      />

      <LogViewerDrawer
        serviceName={activeLogService}
        onClose={() => setActiveLogService(null)}
      />

      <WebhookTesterModal
        isOpen={isWebhookModalOpen}
        onClose={() => setIsWebhookModalOpen(false)}
        defaultChannel={config.notifications?.channel as any || 'slack'}
        defaultDestination={config.notifications?.destination}
      />

      <AddServerWizardModal
        isOpen={isAddServerModalOpen}
        initialTab={addServerModalTab}
        onClose={() => setIsAddServerModalOpen(false)}
        onServerEnrolled={onServerEnrolled}
      />

      <Sidebar
        currentView={currentView}
        onNavigate={setCurrentView}
        hasIncident={hasIncident}
        currentEnvId={currentEnvId}
        environments={environments}
        onEnvChange={handleEnvChange}
        onOpenAddServer={handleOpenAddServer}
        onOpenCommandPalette={handleOpenCommandPalette}
        onOpenWebhookModal={handleOpenWebhookModal}
        onInspectLogs={handleInspectLogs}
      />

      <main className="flex-1 flex flex-col overflow-hidden">
        <Header
          currentView={currentView}
          hasIncident={hasIncident}
          currentEnvId={currentEnvId}
          onOpenAddServer={handleOpenAddServer}
          onOpenWebhookModal={handleOpenWebhookModal}
          onOpenCommandPalette={handleOpenCommandPalette}
          onInspectLogs={handleInspectLogs}
        />

        <div className="flex-1 overflow-auto p-8">
          {renderView(currentView, viewProps)}
        </div>
      </main>
    </div>
  );
};