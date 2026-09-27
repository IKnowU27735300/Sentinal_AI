import React from 'react';
import { Navigate } from '../types';
import { LayoutDashboard, Settings, MessageSquare, Terminal, AlertCircle, ShieldAlert, Activity, Search, Calendar, Bell, Globe, Zap, Layers, Sparkles, Plus, Cloud } from 'lucide-react';
import { Button } from '../ui';
import type { View, EnvironmentInfo } from '../types';

interface SidebarProps {
  currentView: View;
  onNavigate: (view: View) => void;
  hasIncident: boolean;
  currentEnvId: string;
  environments: EnvironmentInfo[];
  onEnvChange: (id: string) => void;
  onOpenAddServer: (tab?: 'direct' | 'vercel' | 'render') => void;
  onOpenCommandPalette: () => void;
  onOpenWebhookModal: () => void;
  onInspectLogs: (service: string) => void;
}

const NAV_ITEMS: Array<{ view: View; label: string; icon: React.ReactNode; href?: string }> = [
  { view: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={19} /> },
  { view: 'topology', label: 'Topology Map', icon: <Activity size={19} /> },
  { view: 'calendar', label: 'Schedule Planner', icon: <Calendar size={19} /> },
  { view: 'config', label: 'Configuration', icon: <Settings size={19} /> },
  { view: 'chat', label: 'AI Assistant', icon: <MessageSquare size={19} /> },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onNavigate,
  hasIncident,
  currentEnvId,
  environments,
  onEnvChange,
  onOpenAddServer,
  onOpenCommandPalette,
  onOpenWebhookModal,
  onInspectLogs,
}) => {
  const currentEnv = environments.find(e => e.id === currentEnvId);

  return (
    <aside className="w-64 bg-gray-900 border-r border-gray-800 flex-shrink-0 flex flex-col justify-between">
      <div>
        <div className="p-6 flex items-center gap-3 border-b border-gray-800">
          <div className="bg-blue-600 p-2.5 rounded-xl shadow-md shadow-blue-600/30">
            <Terminal className="text-white" size={20} />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white block">Sentinel AI</span>
            <span className="text-[10px] text-gray-400 tracking-wider uppercase font-semibold">Autonomous SRE</span>
          </div>
        </div>

        <nav className="p-4 space-y-1.5" role="navigation" aria-label="Main navigation">
          {NAV_ITEMS.map(item => (
            <button
              key={item.view}
              onClick={() => onNavigate(item.view)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl font-medium transition-all ${
                currentView === item.view
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`}
              aria-current={currentView === item.view ? 'page' : undefined}
            >
              <div className="flex items-center gap-3">
                <span className={currentView === item.view ? 'text-white' : 'text-gray-400'}>{item.icon}</span>
                <span>{item.label}</span>
              </div>
              {hasIncident && currentEnvId === 'prod-alpha' && item.view === 'dashboard' && (
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" title="Active Incident" aria-label="Active incident" />
              )}
            </button>
          ))}
        </nav>
      </div>

      <div className="p-4 border-t border-gray-800 space-y-3">
        <Button
          onClick={() => onOpenAddServer('direct')}
          variant="primary"
          fullWidth
          icon={<Sparkles size={14} />}
          className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500"
        >
          Auto-Add Server
        </Button>

        <Button
          onClick={onOpenCommandPalette}
          variant="ghost"
          fullWidth
          icon={<Search size={14} />}
          className="justify-between"
        >
          <span className="flex items-center gap-2">
            <Search size={14} /> Quick Commands
          </span>
          <kbd className="px-1.5 py-0.5 bg-gray-900 border border-gray-700 rounded text-[10px] font-mono">⌘K</kbd>
        </Button>

        <div className="bg-gray-950/80 p-3.5 rounded-xl border border-gray-800">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] text-gray-400 uppercase font-semibold">Agent Engine</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-label="Agent active" />
          </div>
          <div className="text-sm font-semibold text-emerald-400">Autonomous Active</div>
          <div className="text-[11px] text-gray-500 mt-0.5">Connected to Port 3001</div>
        </div>

        <div className="pt-2">
          <label htmlFor="env-select" className="text-[11px] text-gray-400 uppercase font-semibold block mb-1.5">
            Environment
          </label>
          <select
            id="env-select"
            value={currentEnvId}
            onChange={e => onEnvChange(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-blue-500 outline-none"
            aria-label="Select environment"
          >
            {environments.map(env => (
              <option key={env.id} value={env.id} className="bg-gray-900">
                {env.name} ({env.region})
              </option>
            ))}
          </select>
        </div>
      </div>
    </aside>
  );
};