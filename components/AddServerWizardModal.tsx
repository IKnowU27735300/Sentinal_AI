import React, { useState, useEffect } from 'react';
import { DiscoveredServerProfile, AgentConfiguration, CloudProject } from '../types';
import { 
  X, 
  Sparkles, 
  Server, 
  Globe, 
  Cpu, 
  Database, 
  CheckCircle, 
  AlertCircle, 
  Loader2, 
  ArrowRight, 
  ShieldCheck, 
  Zap, 
  Clock,
  Triangle,
  Hexagon,
  Key,
  ExternalLink,
  RefreshCw,
  Layers,
  Check
} from 'lucide-react';

interface AddServerWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onServerEnrolled: (updatedConfig: AgentConfiguration) => void;
  initialTab?: 'direct' | 'vercel' | 'render';
}

type TabType = 'direct' | 'vercel' | 'render';

export const AddServerWizardModal: React.FC<AddServerWizardModalProps> = ({
  isOpen,
  onClose,
  onServerEnrolled,
  initialTab = 'direct'
}) => {
  const [activeTab, setActiveTab] = useState<TabType>(initialTab);

  // Sync initial tab when modal opens or initialTab prop changes
  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // --- Direct / URL Probe State ---
  const [target, setTarget] = useState('');
  const [customName, setCustomName] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanStep, setScanStep] = useState(0);
  const [profile, setProfile] = useState<DiscoveredServerProfile | null>(null);
  const [enrolling, setEnrolling] = useState(false);
  const [enrolledSuccess, setEnrolledSuccess] = useState(false);
  const [error, setError] = useState('');

  // --- Vercel Import State ---
  const [vercelToken, setVercelToken] = useState('');
  const [vercelConnected, setVercelConnected] = useState(false);
  const [vercelAccount, setVercelAccount] = useState('');
  const [vercelProjects, setVercelProjects] = useState<CloudProject[]>([]);
  const [loadingVercel, setLoadingVercel] = useState(false);
  const [importingVercelId, setImportingVercelId] = useState<string | null>(null);

  // --- Render Import State ---
  const [renderApiKey, setRenderApiKey] = useState('');
  const [renderConnected, setRenderConnected] = useState(false);
  const [renderAccount, setRenderAccount] = useState('');
  const [renderServices, setRenderServices] = useState<CloudProject[]>([]);
  const [loadingRender, setLoadingRender] = useState(false);
  const [importingRenderId, setImportingRenderId] = useState<string | null>(null);

  // Global toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // -------------------------------------------------------------
  // Direct Probe Handlers
  // -------------------------------------------------------------
  const samplePresets = [
    { label: 'FastAPI Microservice (:8000)', url: 'http://localhost:8000' },
    { label: 'Cloud API Endpoint', url: 'https://api.github.com' },
    { label: 'Nginx Web Server (:80)', url: 'http://localhost:80' },
    { label: 'PostgreSQL DB (:5432)', url: 'localhost:5432' }
  ];

  const handleScan = async (targetUrl = target) => {
    if (!targetUrl.trim()) {
      setError('Please enter a server URL, IP, or hostname');
      return;
    }
    setError('');
    setScanning(true);
    setProfile(null);
    setEnrolledSuccess(false);

    setScanStep(1);
    const timer1 = setTimeout(() => setScanStep(2), 600);
    const timer2 = setTimeout(() => setScanStep(3), 1200);

    try {
      const res = await fetch('/api/discover-server', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: targetUrl.trim(), customName: customName.trim() })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Server returned error ${res.status}`);
      }

      const data = await res.json();
      setTimeout(() => {
        setProfile(data.profile);
        setScanning(false);
      }, 1500);
    } catch (e: any) {
      console.error("Discovery failed:", e);
      setError(e.message || 'Could not probe target server. Check network connection.');
      setScanning(false);
    } finally {
      clearTimeout(timer1);
      clearTimeout(timer2);
    }
  };

  const handleEnroll = async () => {
    if (!profile) return;
    setEnrolling(true);
    try {
      const res = await fetch('/api/enroll-server', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile })
      });
      if (!res.ok) throw new Error('Failed to enroll server');
      const data = await res.json();
      setEnrolledSuccess(true);
      if (data.config) onServerEnrolled(data.config);
    } catch (e: any) {
      setError(e.message || 'Failed to enroll server into configuration');
    } finally {
      setEnrolling(false);
    }
  };

  const handleReset = () => {
    setProfile(null);
    setEnrolledSuccess(false);
    setTarget('');
    setCustomName('');
    setError('');
  };

  // -------------------------------------------------------------
  // Vercel Handlers
  // -------------------------------------------------------------
  const connectVercel = async (isDemo = false) => {
    setLoadingVercel(true);
    try {
      const connRes = await fetch('/api/cloud-import/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'vercel', apiKey: vercelToken, isDemo })
      });
      const connData = await connRes.json();
      if (!connRes.ok) throw new Error(connData.error || 'Failed to connect to Vercel');

      setVercelConnected(true);
      setVercelAccount(connData.accountName);

      // Fetch projects
      const query = isDemo ? 'provider=vercel&isDemo=true' : `provider=vercel&apiKey=${encodeURIComponent(vercelToken)}`;
      const projRes = await fetch(`/api/cloud-import/projects?${query}`);
      const projData = await projRes.json();
      setVercelProjects(projData.projects || []);
      showToast(`Connected to Vercel: ${connData.accountName}`);
    } catch (e: any) {
      setError(e.message || 'Failed to connect to Vercel');
    } finally {
      setLoadingVercel(false);
    }
  };

  const importVercelProject = async (project: CloudProject) => {
    setImportingVercelId(project.id);
    try {
      const res = await fetch('/api/cloud-import/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project })
      });
      if (!res.ok) throw new Error('Failed to import project');
      const data = await res.json();
      
      // Update local status
      setVercelProjects(prev => prev.map(p => p.id === project.id ? { ...p, isImported: true } : p));
      if (data.config) onServerEnrolled(data.config);
      showToast(`Vercel project '${project.name}' imported & under autonomous monitoring!`);
    } catch (e: any) {
      setError(e.message || 'Error importing Vercel project');
    } finally {
      setImportingVercelId(null);
    }
  };

  // -------------------------------------------------------------
  // Render Handlers
  // -------------------------------------------------------------
  const connectRender = async (isDemo = false) => {
    setLoadingRender(true);
    try {
      const connRes = await fetch('/api/cloud-import/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'render', apiKey: renderApiKey, isDemo })
      });
      const connData = await connRes.json();
      if (!connRes.ok) throw new Error(connData.error || 'Failed to connect to Render');

      setRenderConnected(true);
      setRenderAccount(connData.accountName);

      // Fetch services
      const query = isDemo ? 'provider=render&isDemo=true' : `provider=render&apiKey=${encodeURIComponent(renderApiKey)}`;
      const srvRes = await fetch(`/api/cloud-import/projects?${query}`);
      const srvData = await srvRes.json();
      setRenderServices(srvData.projects || []);
      showToast(`Connected to Render: ${connData.accountName}`);
    } catch (e: any) {
      setError(e.message || 'Failed to connect to Render');
    } finally {
      setLoadingRender(false);
    }
  };

  const importRenderService = async (service: CloudProject) => {
    setImportingRenderId(service.id);
    try {
      const res = await fetch('/api/cloud-import/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: service })
      });
      if (!res.ok) throw new Error('Failed to import service');
      const data = await res.json();
      
      // Update local status
      setRenderServices(prev => prev.map(s => s.id === service.id ? { ...s, isImported: true } : s));
      if (data.config) onServerEnrolled(data.config);
      showToast(`Render service '${service.name}' imported & autonomous watchdog attached!`);
    } catch (e: any) {
      setError(e.message || 'Error importing Render service');
    } finally {
      setImportingRenderId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-3xl bg-gray-900 border border-gray-700 rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="p-5 border-b border-gray-800 bg-gray-950 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 text-white rounded-2xl shadow-lg shadow-blue-600/30">
              <Sparkles size={22} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                Add &amp; Import Infrastructure
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-blue-900/60 text-blue-300 border border-blue-700">
                  Zero-Config
                </span>
              </h3>
              <p className="text-xs text-gray-400">Onboard local servers, Docker nodes, or import directly from Vercel &amp; Render</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-gray-800 transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-800 bg-gray-950/80 px-6 pt-2 gap-2 flex-shrink-0">
          <button
            onClick={() => setActiveTab('direct')}
            className={`pb-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'direct'
                ? 'border-blue-500 text-white'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Zap size={14} className={activeTab === 'direct' ? 'text-blue-400' : ''} />
            <span>Direct URL / IP Probe</span>
          </button>

          <button
            onClick={() => setActiveTab('vercel')}
            className={`pb-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'vercel'
                ? 'border-white text-white'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Triangle size={13} className="fill-current" />
            <span>Vercel Projects</span>
            {vercelConnected && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 ml-1"></span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('render')}
            className={`pb-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'render'
                ? 'border-emerald-500 text-white'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Hexagon size={14} className={activeTab === 'render' ? 'text-emerald-400' : ''} />
            <span>Render Services</span>
            {renderConnected && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 ml-1"></span>
            )}
          </button>
        </div>

        {/* Toast Feedback */}
        {toastMessage && (
          <div className="bg-emerald-950/80 border-b border-emerald-500/50 px-6 py-2.5 text-xs text-emerald-300 flex items-center gap-2 animate-in fade-in flex-shrink-0">
            <CheckCircle size={14} className="text-emerald-400 flex-shrink-0" />
            <span className="font-medium">{toastMessage}</span>
          </div>
        )}

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          
          {/* ========================================================= */}
          {/* TAB 1: DIRECT URL / IP PROBE                              */}
          {/* ========================================================= */}
          {activeTab === 'direct' && (
            <div>
              {enrolledSuccess ? (
                <div className="py-8 text-center space-y-4">
                  <div className="w-16 h-16 bg-emerald-500/20 border border-emerald-500/40 rounded-full flex items-center justify-center mx-auto text-emerald-400">
                    <CheckCircle size={36} />
                  </div>
                  <h4 className="text-xl font-bold text-white">Server Enrolled Successfully!</h4>
                  <p className="text-sm text-gray-300 max-w-md mx-auto leading-relaxed">
                    Sentinel has added <strong className="text-emerald-400">{profile?.name}</strong> to your infrastructure monitoring loop. Active health probes and auto-remediation are now active.
                  </p>
                  <div className="pt-4 flex items-center justify-center gap-3">
                    <button
                      onClick={onClose}
                      className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-lg transition"
                    >
                      View in Dashboard
                    </button>
                    <button
                      onClick={handleReset}
                      className="px-4 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs rounded-xl transition"
                    >
                      Add Another Server
                    </button>
                  </div>
                </div>
              ) : !profile && !scanning ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-300 mb-2">
                      Server Endpoint (URL, IP Address, or Host:Port)
                    </label>
                    <div className="flex gap-2">
                      <input 
                        type="text"
                        value={target}
                        onChange={(e) => setTarget(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleScan()}
                        placeholder="e.g. https://api.mycompany.com or 192.168.1.50:8000"
                        className="flex-1 bg-gray-950 border border-gray-700 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 outline-none font-mono"
                      />
                      <button
                        onClick={() => handleScan()}
                        className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-600/30 flex items-center gap-2 transition"
                      >
                        <span>Inspect</span>
                        <ArrowRight size={16} />
                      </button>
                    </div>
                    {error && <p className="text-xs text-red-400 mt-2 flex items-center gap-1"><AlertCircle size={14} />{error}</p>}
                  </div>

                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Optional Friendly Identifier</label>
                    <input 
                      type="text"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="e.g. billing-microservice (leave blank to auto-name)"
                      className="w-full bg-gray-950 border border-gray-700 rounded-xl px-4 py-2 text-xs text-white focus:ring-1 focus:ring-blue-500 outline-none"
                    />
                  </div>

                  {/* Presets */}
                  <div className="pt-2">
                    <span className="text-[11px] text-gray-400 block mb-2 font-medium">Or pick a test target:</span>
                    <div className="flex flex-wrap gap-2">
                      {samplePresets.map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setTarget(preset.url);
                            handleScan(preset.url);
                          }}
                          className="text-xs px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white border border-gray-700 transition"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : scanning ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-6">
                  <div className="relative">
                    <div className="w-20 h-20 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin flex items-center justify-center">
                      <Server className="text-blue-400 animate-pulse" size={32} />
                    </div>
                  </div>

                  <div className="text-center space-y-2">
                    <h4 className="text-base font-bold text-white">Sentinel Auto-Discovery Active</h4>
                    <div className="space-y-1 text-xs text-gray-400 font-mono">
                      <p className={scanStep >= 1 ? 'text-blue-400' : 'opacity-40'}>
                        ⚡ [1/3] Probing TCP/HTTP port availability at {target}...
                      </p>
                      <p className={scanStep >= 2 ? 'text-blue-400' : 'opacity-40'}>
                        🔍 [2/3] Analyzing server headers &amp; tech stack signatures...
                      </p>
                      <p className={scanStep >= 3 ? 'text-emerald-400' : 'opacity-40'}>
                        🩺 [3/3] Validating /health probe &amp; calculating latency...
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                /* Profile Result Card */
                <div className="space-y-5 animate-in fade-in">
                  <div className="p-5 bg-gradient-to-br from-gray-950 to-blue-950/40 border border-blue-500/40 rounded-2xl shadow-xl space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-blue-600/20 text-blue-400 rounded-xl border border-blue-500/30">
                          {profile?.type === 'postgres' && <Database size={22} />}
                          {profile?.type === 'nginx' && <Server size={22} />}
                          {profile?.type === 'docker' && <Cpu size={22} />}
                          {profile?.type !== 'postgres' && profile?.type !== 'nginx' && profile?.type !== 'docker' && <Globe size={22} />}
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-white flex items-center gap-2">
                            {profile?.name}
                            <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                              {profile?.type}
                            </span>
                          </h4>
                          <p className="text-xs text-blue-300 font-medium">{profile?.detectedStack}</p>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 justify-end">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                          {profile?.latencyMs}ms Latency
                        </span>
                        <span className="text-[10px] text-gray-400">Response Verified</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                      <div className="bg-gray-900/80 p-3 rounded-xl border border-gray-800">
                        <span className="text-[10px] text-gray-500 uppercase font-semibold block">Target Host</span>
                        <span className="font-mono text-gray-200">{profile?.host}</span>
                      </div>
                      <div className="bg-gray-900/80 p-3 rounded-xl border border-gray-800">
                        <span className="text-[10px] text-gray-500 uppercase font-semibold block">Health Probe Endpoint</span>
                        <span className="font-mono text-emerald-400 truncate block" title={profile?.healthCheck}>
                          {profile?.healthCheck}
                        </span>
                      </div>
                    </div>

                    <div className="bg-gray-900/50 p-3 rounded-xl border border-gray-800/80 text-xs text-gray-300 space-y-1">
                      <span className="text-gray-400 font-semibold block">Auto-Configured Policies:</span>
                      <div className="flex flex-wrap gap-2 text-[11px] pt-1">
                        <span className="px-2 py-0.5 rounded bg-purple-900/40 text-purple-300 border border-purple-700/50">
                          ✓ Auto-Restart on Crash
                        </span>
                        <span className="px-2 py-0.5 rounded bg-blue-900/40 text-blue-300 border border-blue-700/50">
                          ✓ 30s Health Check Probe
                        </span>
                        <span className="px-2 py-0.5 rounded bg-emerald-900/40 text-emerald-300 border border-emerald-700/50">
                          ✓ Weekly Maintenance Window Synced
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="text-xs text-gray-400 hover:text-white transition"
                    >
                      ← Scan different target
                    </button>
                    <button
                      onClick={handleEnroll}
                      disabled={enrolling}
                      className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-xl shadow-emerald-600/30 flex items-center gap-2 transition disabled:opacity-50"
                    >
                      {enrolling ? <Loader2 className="animate-spin" size={16} /> : <Zap size={16} />}
                      <span>{enrolling ? 'Enrolling Server...' : 'Auto-Enroll & Start Maintenance'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 2: VERCEL PROJECTS IMPORT                             */}
          {/* ========================================================= */}
          {activeTab === 'vercel' && (
            <div className="space-y-6">
              {/* Vercel Header Banner */}
              <div className="p-4 bg-gradient-to-r from-gray-950 via-gray-900 to-gray-950 border border-gray-800 rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-black border border-gray-700 rounded-xl flex items-center justify-center text-white shadow-md">
                    <Triangle size={18} className="fill-current" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      Vercel Cloud Integration
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-800 text-gray-300 border border-gray-700">
                        Next.js &amp; Edge
                      </span>
                    </h4>
                    <p className="text-xs text-gray-400">Import live Vercel deployments into Sentinel for uptime &amp; latency supervision</p>
                  </div>
                </div>

                {vercelConnected && (
                  <div className="text-right">
                    <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 justify-end">
                      <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                      {vercelAccount}
                    </span>
                    <button
                      onClick={() => connectVercel(true)}
                      className="text-[10px] text-gray-400 hover:text-white underline flex items-center gap-1 mt-0.5 justify-end"
                    >
                      <RefreshCw size={10} /> Refresh
                    </button>
                  </div>
                )}
              </div>

              {/* Connection Controls if not connected */}
              {!vercelConnected ? (
                <div className="p-6 bg-gray-950 border border-gray-800 rounded-2xl space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1 flex items-center gap-1.5">
                      <Key size={13} className="text-gray-400" />
                      Vercel Personal Access Token
                    </label>
                    <input 
                      type="password"
                      value={vercelToken}
                      onChange={(e) => setVercelToken(e.target.value)}
                      placeholder="Enter your Vercel API token (starts with vercel_...)"
                      className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-500 focus:ring-2 focus:ring-white outline-none font-mono"
                    />
                    <p className="text-[11px] text-gray-500 mt-1.5">
                      Found in Vercel Dashboard &gt; Account Settings &gt; Tokens
                    </p>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      onClick={() => connectVercel(false)}
                      disabled={loadingVercel || !vercelToken.trim()}
                      className="px-5 py-2.5 bg-white hover:bg-gray-200 text-black text-xs font-bold rounded-xl shadow-lg transition flex items-center gap-2 disabled:opacity-40"
                    >
                      {loadingVercel ? <Loader2 className="animate-spin" size={14} /> : <Triangle size={12} className="fill-current" />}
                      <span>Connect Vercel API</span>
                    </button>

                    <span className="text-xs text-gray-500">or</span>

                    <button
                      onClick={() => connectVercel(true)}
                      disabled={loadingVercel}
                      className="px-4 py-2.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/40 text-xs font-semibold rounded-xl transition flex items-center gap-2"
                    >
                      <Sparkles size={13} className="text-blue-400" />
                      <span>Connect Demo Team (Instant Sandbox)</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Projects List */
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                      Discovered Vercel Deployments ({vercelProjects.length})
                    </span>
                    <button
                      onClick={() => { setVercelConnected(false); setVercelProjects([]); }}
                      className="text-[11px] text-gray-500 hover:text-gray-300"
                    >
                      Disconnect
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {vercelProjects.map((p) => (
                      <div 
                        key={p.id}
                        className="bg-gray-950 p-4 rounded-2xl border border-gray-800 hover:border-gray-700 transition flex flex-col justify-between space-y-3"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h5 className="text-sm font-bold text-white flex items-center gap-1.5">
                                <Triangle size={11} className="fill-current text-white" />
                                {p.name}
                              </h5>
                              <span className="text-[11px] text-blue-400 font-medium block mt-0.5">
                                {p.framework}
                              </span>
                            </div>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                              {p.latencyMs}ms
                            </span>
                          </div>

                          <a 
                            href={p.url} 
                            target="_blank" 
                            rel="noreferrer"
                            className="text-xs text-gray-400 hover:text-white flex items-center gap-1 mt-2 truncate font-mono"
                          >
                            <span className="truncate">{p.url}</span>
                            <ExternalLink size={11} className="flex-shrink-0" />
                          </a>

                          <div className="flex items-center gap-2 mt-2 text-[10px] text-gray-500">
                            <span>Region: {p.region}</span>
                            <span>•</span>
                            <span>{p.branch ? `branch: ${p.branch}` : 'production'}</span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-gray-800/80 flex items-center justify-between">
                          <span className="text-[10px] text-gray-400 font-mono truncate max-w-[130px]">
                            {p.healthCheck}
                          </span>
                          
                          {p.isImported ? (
                            <span className="px-3 py-1 bg-emerald-950/60 border border-emerald-600/40 text-emerald-400 text-xs font-semibold rounded-lg flex items-center gap-1.5">
                              <Check size={13} />
                              <span>Monitored</span>
                            </span>
                          ) : (
                            <button
                              onClick={() => importVercelProject(p)}
                              disabled={importingVercelId === p.id}
                              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg shadow transition flex items-center gap-1.5 disabled:opacity-50"
                            >
                              {importingVercelId === p.id ? (
                                <Loader2 className="animate-spin" size={13} />
                              ) : (
                                <Zap size={13} />
                              )}
                              <span>Import &amp; Maintain</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 3: RENDER SERVICES IMPORT                             */}
          {/* ========================================================= */}
          {activeTab === 'render' && (
            <div className="space-y-6">
              {/* Render Header Banner */}
              <div className="p-4 bg-gradient-to-r from-gray-950 via-emerald-950/30 to-gray-950 border border-emerald-900/40 rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-950/80 border border-emerald-500/40 rounded-xl flex items-center justify-center text-emerald-400 shadow-md">
                    <Hexagon size={20} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      Render Cloud Integration
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-900/50 text-emerald-300 border border-emerald-700">
                        Web, Workers &amp; DB
                      </span>
                    </h4>
                    <p className="text-xs text-gray-400">Import Python, Node, Go web services &amp; background workers from Render</p>
                  </div>
                </div>

                {renderConnected && (
                  <div className="text-right">
                    <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 justify-end">
                      <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                      {renderAccount}
                    </span>
                    <button
                      onClick={() => connectRender(true)}
                      className="text-[10px] text-gray-400 hover:text-white underline flex items-center gap-1 mt-0.5 justify-end"
                    >
                      <RefreshCw size={10} /> Refresh
                    </button>
                  </div>
                )}
              </div>

              {/* Connection Controls if not connected */}
              {!renderConnected ? (
                <div className="p-6 bg-gray-950 border border-gray-800 rounded-2xl space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1 flex items-center gap-1.5">
                      <Key size={13} className="text-gray-400" />
                      Render API Key
                    </label>
                    <input 
                      type="password"
                      value={renderApiKey}
                      onChange={(e) => setRenderApiKey(e.target.value)}
                      placeholder="Enter your Render API key (starts with rnd_...)"
                      className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-500 focus:ring-2 focus:ring-emerald-500 outline-none font-mono"
                    />
                    <p className="text-[11px] text-gray-500 mt-1.5">
                      Found in Render Dashboard &gt; Account Settings &gt; API Keys
                    </p>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      onClick={() => connectRender(false)}
                      disabled={loadingRender || !renderApiKey.trim()}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg transition flex items-center gap-2 disabled:opacity-40"
                    >
                      {loadingRender ? <Loader2 className="animate-spin" size={14} /> : <Hexagon size={13} />}
                      <span>Connect Render API</span>
                    </button>

                    <span className="text-xs text-gray-500">or</span>

                    <button
                      onClick={() => connectRender(true)}
                      disabled={loadingRender}
                      className="px-4 py-2.5 bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-500/40 text-xs font-semibold rounded-xl transition flex items-center gap-2"
                    >
                      <Sparkles size={13} className="text-emerald-400" />
                      <span>Connect Demo Workspace (Instant Sandbox)</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Services List */
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                      Discovered Render Services ({renderServices.length})
                    </span>
                    <button
                      onClick={() => { setRenderConnected(false); setRenderServices([]); }}
                      className="text-[11px] text-gray-500 hover:text-gray-300"
                    >
                      Disconnect
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {renderServices.map((s) => (
                      <div 
                        key={s.id}
                        className="bg-gray-950 p-4 rounded-2xl border border-gray-800 hover:border-emerald-900/60 transition flex flex-col justify-between space-y-3"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h5 className="text-sm font-bold text-white flex items-center gap-1.5">
                                <Hexagon size={13} className="text-emerald-400" />
                                {s.name}
                              </h5>
                              <span className="text-[11px] text-emerald-300 font-medium block mt-0.5">
                                {s.framework}
                              </span>
                            </div>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                              {s.latencyMs}ms
                            </span>
                          </div>

                          <div className="text-xs text-gray-400 flex items-center gap-1 mt-2 truncate font-mono">
                            <span className="truncate">{s.url}</span>
                          </div>

                          <div className="flex items-center gap-2 mt-2 text-[10px] text-gray-500">
                            <span>Region: {s.region}</span>
                            <span>•</span>
                            <span className="capitalize">status: {s.status}</span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-gray-800/80 flex items-center justify-between">
                          <span className="text-[10px] text-gray-400 font-mono truncate max-w-[130px]">
                            {s.healthCheck || 'HTTP / TCP probe'}
                          </span>
                          
                          {s.isImported ? (
                            <span className="px-3 py-1 bg-emerald-950/60 border border-emerald-600/40 text-emerald-400 text-xs font-semibold rounded-lg flex items-center gap-1.5">
                              <Check size={13} />
                              <span>Monitored</span>
                            </span>
                          ) : (
                            <button
                              onClick={() => importRenderService(s)}
                              disabled={importingRenderId === s.id}
                              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg shadow transition flex items-center gap-1.5 disabled:opacity-50"
                            >
                              {importingRenderId === s.id ? (
                                <Loader2 className="animate-spin" size={13} />
                              ) : (
                                <Zap size={13} />
                              )}
                              <span>Import &amp; Maintain</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
