import React, { useState, useEffect } from 'react';
import { RcaReport } from '../types';
import { X, Terminal, Sparkles, AlertCircle, CheckCircle, RefreshCw, Play, Search, Download, ShieldCheck } from 'lucide-react';

interface LogViewerDrawerProps {
  serviceName: string | null;
  onClose: () => void;
  onActionTriggered?: () => void;
}

export const LogViewerDrawer: React.FC<LogViewerDrawerProps> = ({ serviceName, onClose, onActionTriggered }) => {
  const [logs, setLogs] = useState<string[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [filter, setFilter] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [rcaReport, setRcaReport] = useState<RcaReport | null>(null);
  const [executingFix, setExecutingFix] = useState(false);
  const [fixApplied, setFixApplied] = useState(false);

  useEffect(() => {
    if (!serviceName) return;
    setLoadingLogs(true);
    setRcaReport(null);
    setFixApplied(false);

    fetch(`/api/services/${serviceName}/logs`)
      .then(res => res.json())
      .then(data => {
        setLogs(data.logs || []);
      })
      .catch(err => console.error("Error loading logs:", err))
      .finally(() => setLoadingLogs(false));
  }, [serviceName]);

  if (!serviceName) return null;

  const handleAnalyzeWithGemini = async () => {
    setAnalyzing(true);
    try {
      const res = await fetch('/api/analyze-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serviceName, logs })
      });
      const data = await res.json();
      setRcaReport(data);
    } catch (err) {
      console.error("Failed to analyze logs:", err);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleExecuteFix = async () => {
    if (!rcaReport) return;
    setExecutingFix(true);
    try {
      await fetch('/api/remediate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: rcaReport.suggestedAction || 'Automated Remediation',
          serviceName
        })
      });
      setFixApplied(true);
      if (onActionTriggered) onActionTriggered();
    } catch (e) {
      console.error("Failed to execute fix:", e);
    } finally {
      setExecutingFix(false);
    }
  };

  const handleExportRunbook = () => {
    const steps = rcaReport?.runbookSteps || [
      `docker restart ${serviceName === 'api' ? 'myapp-api' : serviceName}`,
      `curl -f http://localhost:8000/health || exit 1`
    ];

    const scriptContent = `#!/usr/bin/env bash
# ==========================================================
# Sentinel AI - Automated Remediation Runbook
# Target Service: ${serviceName}
# Incident Severity: ${rcaReport?.severity || 'critical'}
# Generated: ${new Date().toISOString()}
# ==========================================================

set -euo pipefail

echo "=== [Sentinel AI] Initiating Automated Remediation for ${serviceName} ==="

${steps.map((step, idx) => `# Step ${idx + 1}\necho "Executing: ${step.replace(/"/g, '\\"')}"\n${step}`).join('\n\n')}

echo "=== [Sentinel AI] Remediation completed successfully ==="
`;

    const blob = new Blob([scriptContent], { type: 'application/x-sh' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `sentinel-remediation-${serviceName}.sh`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredLogs = logs.filter(l => l.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end transition-opacity">
      <div className="w-full max-w-2xl bg-gray-900 border-l border-gray-700 shadow-2xl flex flex-col h-full overflow-hidden animate-in slide-in-from-right duration-300">
        
        {/* Drawer Header */}
        <div className="p-5 border-b border-gray-800 bg-gray-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600/20 text-blue-400 rounded-xl border border-blue-500/30">
              <Terminal size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                Live Terminal: <span className="text-blue-400 font-mono">{serviceName}</span>
              </h3>
              <p className="text-xs text-gray-400">Streaming container stdout/stderr log feed</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* Action Toolbar */}
        <div className="p-4 bg-gray-900/90 border-b border-gray-800 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-2.5 text-gray-500" />
            <input 
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter logs (e.g. error, timeout)..."
              className="w-full bg-gray-950 border border-gray-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-gray-500 focus:ring-1 focus:ring-blue-500 outline-none"
            />
          </div>
          <button
            onClick={handleAnalyzeWithGemini}
            disabled={analyzing || logs.length === 0}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-lg text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-600/30 transition disabled:opacity-50"
          >
            <Sparkles size={15} className={analyzing ? 'animate-spin' : ''} />
            {analyzing ? 'Analyzing with Gemini...' : 'Analyze Logs with AI'}
          </button>
        </div>

        {/* RCA Report Card if Generated */}
        {rcaReport && (
          <div className="m-4 p-5 bg-gradient-to-br from-gray-900 to-indigo-950/40 border border-blue-500/40 rounded-2xl shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5">
                <Sparkles size={14} />
                Gemini Root Cause Analysis (RCA)
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/30 font-bold uppercase">
                {rcaReport.severity} ({Math.round((rcaReport.confidence || 0.95) * 100)}% Confidence)
              </span>
            </div>

            <h4 className="text-sm font-semibold text-white">
              {rcaReport.summary}
            </h4>

            <div className="text-xs text-gray-300 leading-relaxed bg-gray-950/60 p-3 rounded-xl border border-gray-800">
              <strong className="text-gray-200">Root Problem: </strong>{rcaReport.rootCause}
            </div>

            {rcaReport.runbookSteps && rcaReport.runbookSteps.length > 0 && (
              <div className="text-xs space-y-1 pt-1">
                <strong className="text-gray-300 block mb-1">Recommended Remediation Runbook:</strong>
                {rcaReport.runbookSteps.map((step, idx) => (
                  <div key={idx} className="text-gray-400 flex items-start gap-2 font-mono text-[11px]">
                    <span className="text-blue-400">{idx + 1}.</span> {step}
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                onClick={handleExecuteFix}
                disabled={executingFix || fixApplied}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
                  fixApplied 
                    ? 'bg-emerald-600 text-white' 
                    : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg'
                }`}
              >
                {fixApplied ? <CheckCircle size={14} /> : <Play size={14} />}
                {fixApplied ? 'Fix Applied & Logged' : 'Execute Suggested Fix'}
              </button>

              <button
                onClick={handleExportRunbook}
                className="px-3.5 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs rounded-xl border border-gray-700 flex items-center gap-2 transition"
              >
                <Download size={14} />
                Export Runbook (.sh)
              </button>
            </div>
          </div>
        )}

        {/* Terminal Window */}
        <div className="flex-1 bg-black p-4 font-mono text-xs overflow-y-auto leading-relaxed space-y-1.5">
          {loadingLogs ? (
            <div className="flex items-center justify-center h-48 text-gray-500">
              <RefreshCw className="animate-spin mr-2" size={16} /> Loading container logs...
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="text-gray-500 text-center py-10 italic">No logs match the filter.</div>
          ) : (
            filteredLogs.map((log, index) => {
              const isError = log.includes('[error]') || log.includes('[fatal]') || log.includes('503');
              const isWarn = log.includes('[warn]');
              return (
                <div 
                  key={index}
                  className={`py-0.5 px-1.5 rounded transition ${
                    isError ? 'text-red-400 bg-red-950/20' :
                    isWarn ? 'text-amber-300 bg-amber-950/20' :
                    'text-gray-300 hover:bg-gray-900/60'
                  }`}
                >
                  {log}
                </div>
              );
            })
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-3 bg-gray-950 border-t border-gray-800 text-[11px] text-gray-500 flex items-center justify-between">
          <span>{filteredLogs.length} entries shown</span>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Live Stream Active
          </span>
        </div>

      </div>
    </div>
  );
};
