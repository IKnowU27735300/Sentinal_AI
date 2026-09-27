import React from 'react';
import type { View } from '../types';
import { LayoutDashboard, Settings, MessageSquare, Activity, Calendar, Plus, Cloud, Layers, Bell, Search, ShieldAlert } from 'lucide-react';
import { Button, ThemeToggle } from '../ui';

interface HeaderProps {
  currentView: View;
  hasIncident: boolean;
  currentEnvId: string;
  onOpenAddServer: (tab?: 'direct' | 'vercel' | 'render') => void;
  onOpenWebhookModal: () => void;
  onOpenCommandPalette: () => void;
  onInspectLogs: (service: string) => void;
}

const VIEW_TITLES: Record<View, string> = {
  dashboard: 'Infrastructure Dashboard',
  topology: 'Infrastructure Topology Map',
  calendar: 'Weekly Maintenance Window Planner',
  config: 'Infrastructure Configuration',
  chat: 'Sentinel DevOps Assistant',
};

export const Header: React.FC<HeaderProps> = ({
  currentView,
  hasIncident,
  currentEnvId,
  onOpenAddServer,
  onOpenWebhookModal,
  onOpenCommandPalette,
  onInspectLogs,
}) => {
  return (
    <header className="h-16 bg-gray-900 border-b border-gray-800 flex items-center justify-between px-8">
      <h1 className="text-lg font-bold text-white capitalize flex items-center gap-2.5">
        {VIEW_TITLES[currentView]}
      </h1>

      <div className="flex items-center gap-3">
        <Button
          onClick={() => onOpenAddServer('direct')}
          variant="success"
          size="sm"
          icon={<Plus size={14} />}
        >
          Auto-Add Server
        </Button>

        <Button
          onClick={() => onOpenAddServer('vercel')}
          variant="ghost"
          size="sm"
          icon={<Cloud size={13} className="text-blue-400" />}
          className="hidden sm:flex"
        >
          Cloud Import
        </Button>

        <div className="flex items-center gap-2 bg-gray-800 px-2.5 py-1 rounded-xl border border-gray-700">
          <Layers size={14} className="text-blue-400" />
          <select
            value={currentEnvId}
            onChange={e => window.dispatchEvent(new CustomEvent('env-change', { detail: e.target.value }))}
            className="bg-transparent text-xs text-white outline-none cursor-pointer font-medium"
            aria-label="Select environment"
          >
            <option value="prod-alpha" className="bg-gray-900">Production-Alpha (us-east-1)</option>
            <option value="staging-eu" className="bg-gray-900">Staging-EU (europe-west3)</option>
            <option value="dr-us-west" className="bg-gray-900">DR-Standby-US-West (us-west-2)</option>
          </select>
        </div>

        <Button
          onClick={onOpenWebhookModal}
          variant="ghost"
          size="sm"
          icon={<Bell size={13} className="text-amber-400" />}
          className="hidden md:flex"
        >
          ChatOps
        </Button>

        <Button
          onClick={onOpenCommandPalette}
          variant="ghost"
          size="sm"
          icon={<Search size={13} />}
          className="hidden md:flex"
        >
          <kbd className="bg-gray-900 px-1 py-0.5 rounded text-[10px] font-mono">⌘K</kbd>
        </Button>

        <ThemeToggle />

        {hasIncident && currentEnvId === 'prod-alpha' && (
          <Button
            onClick={() => onInspectLogs('api')}
            variant="danger"
            size="sm"
            icon={<ShieldAlert size={14} className="text-red-400" />}
            className="bg-red-950/60 border border-red-600/60 text-red-300 hover:bg-red-900/60"
          >
            Active Alert (api)
          </Button>
        )}
      </div>
    </header>
  );
};