import React, { useState, useEffect } from 'react';
import { Search, LayoutDashboard, Settings, MessageSquare, Terminal, Activity, Download, RefreshCw, X, Sparkles, Calendar, Plus, Triangle, Hexagon } from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: 'dashboard' | 'config' | 'chat' | 'topology' | 'calendar') => void;
  onInspectLogs: (serviceName: string) => void;
  onOpenAddServer?: (tab?: 'direct' | 'vercel' | 'render') => void;
}

interface CommandItem {
  id: string;
  title: string;
  category: string;
  icon: React.ReactNode;
  action: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onInspectLogs,
  onOpenAddServer
}) => {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else setSearch('');
      } else if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const commands: CommandItem[] = [
    {
      id: 'action-add-server',
      title: 'Auto-Discover & Add New Server (AI Zero-Config)',
      category: 'Actions',
      icon: <Sparkles size={16} className="text-emerald-400" />,
      action: () => { if (onOpenAddServer) onOpenAddServer('direct'); onClose(); }
    },
    {
      id: 'action-import-vercel',
      title: 'Import Projects from Vercel (▲ Next.js / Edge)',
      category: 'Cloud Imports',
      icon: <Triangle size={15} className="fill-current text-white" />,
      action: () => { if (onOpenAddServer) onOpenAddServer('vercel'); onClose(); }
    },
    {
      id: 'action-import-render',
      title: 'Import Web Services from Render (⬡ Python / Node)',
      category: 'Cloud Imports',
      icon: <Hexagon size={15} className="text-emerald-400" />,
      action: () => { if (onOpenAddServer) onOpenAddServer('render'); onClose(); }
    },
    {
      id: 'nav-dashboard',
      title: 'Go to Dashboard',
      category: 'Navigation',
      icon: <LayoutDashboard size={16} className="text-blue-400" />,
      action: () => { onNavigate('dashboard'); onClose(); }
    },
    {
      id: 'nav-topology',
      title: 'View Infrastructure Topology Map',
      category: 'Navigation',
      icon: <Activity size={16} className="text-emerald-400" />,
      action: () => { onNavigate('topology'); onClose(); }
    },
    {
      id: 'nav-calendar',
      title: 'View Schedule Planner & Optimizer',
      category: 'Navigation',
      icon: <Calendar size={16} className="text-purple-400" />,
      action: () => { onNavigate('calendar'); onClose(); }
    },
    {
      id: 'nav-config',
      title: 'Edit Server Configuration',
      category: 'Navigation',
      icon: <Settings size={16} className="text-purple-400" />,
      action: () => { onNavigate('config'); onClose(); }
    },
    {
      id: 'nav-chat',
      title: 'Ask Sentinel DevOps AI',
      category: 'Navigation',
      icon: <MessageSquare size={16} className="text-indigo-400" />,
      action: () => { onNavigate('chat'); onClose(); }
    },
    {
      id: 'logs-api',
      title: 'Inspect Live Logs: Production API (Critical)',
      category: 'Diagnostics',
      icon: <Terminal size={16} className="text-red-400" />,
      action: () => { onInspectLogs('api'); onClose(); }
    },
    {
      id: 'logs-db',
      title: 'Inspect Live Logs: PostgreSQL Database',
      category: 'Diagnostics',
      icon: <Terminal size={16} className="text-amber-400" />,
      action: () => { onInspectLogs('database'); onClose(); }
    },
    {
      id: 'logs-nginx',
      title: 'Inspect Live Logs: Nginx Frontend',
      category: 'Diagnostics',
      icon: <Terminal size={16} className="text-emerald-400" />,
      action: () => { onInspectLogs('frontend'); onClose(); }
    }
  ];

  const filteredCommands = commands.filter(c =>
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.category.toLowerCase().includes(search.toLowerCase())
  );

  const handleKeyDownModal = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % (filteredCommands.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + filteredCommands.length) % (filteredCommands.length || 1));
    } else if (e.key === 'Enter' && filteredCommands[selectedIndex]) {
      e.preventDefault();
      filteredCommands[selectedIndex].action();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center pt-24 p-4">
      <div 
        className="w-full max-w-xl bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onKeyDown={handleKeyDownModal}
      >
        {/* Search Header */}
        <div className="p-4 border-b border-gray-800 flex items-center gap-3 bg-gray-950">
          <Search className="text-gray-400" size={18} />
          <input 
            type="text"
            autoFocus
            value={search}
            onChange={(e) => { setSearch(e.target.value); setSelectedIndex(0); }}
            placeholder="Type a command, search services, or jump to view..."
            className="flex-1 bg-transparent text-sm text-white placeholder-gray-500 outline-none"
          />
          <span className="text-[10px] font-mono text-gray-400 px-2 py-0.5 rounded bg-gray-800 border border-gray-700">
            ESC
          </span>
        </div>

        {/* Command List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filteredCommands.length === 0 ? (
            <div className="p-8 text-center text-xs text-gray-500">
              No matching commands or services found.
            </div>
          ) : (
            filteredCommands.map((cmd, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={cmd.id}
                  onClick={cmd.action}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between p-3 rounded-xl text-xs cursor-pointer transition ${
                    isSelected ? 'bg-blue-600 text-white shadow-md' : 'text-gray-300 hover:bg-gray-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {cmd.icon}
                    <span className="font-medium">{cmd.title}</span>
                  </div>
                  <span className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded ${
                    isSelected ? 'bg-blue-700 text-blue-200' : 'bg-gray-800 text-gray-400'
                  }`}>
                    {cmd.category}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-3 bg-gray-950 border-t border-gray-800 text-[11px] text-gray-500 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>Navigate <kbd className="px-1 py-0.5 bg-gray-800 rounded font-mono">↑</kbd><kbd className="px-1 py-0.5 bg-gray-800 rounded font-mono">↓</kbd></span>
            <span>Select <kbd className="px-1 py-0.5 bg-gray-800 rounded font-mono">↵</kbd></span>
          </div>
          <span>Sentinel Command Hub</span>
        </div>
      </div>
    </div>
  );
};
