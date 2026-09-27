import React, { useState } from 'react';
import { X, Bell, Send, CheckCircle, AlertTriangle, MessageSquare, Terminal, Zap } from 'lucide-react';

interface WebhookTesterModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultChannel?: 'slack' | 'discord' | 'pagerduty';
  defaultDestination?: string;
  onWebhookDispatched?: () => void;
}

export const WebhookTesterModal: React.FC<WebhookTesterModalProps> = ({
  isOpen,
  onClose,
  defaultChannel = 'slack',
  defaultDestination = '',
  onWebhookDispatched
}) => {
  const [channel, setChannel] = useState<'slack' | 'discord' | 'pagerduty'>(defaultChannel);
  const [destination, setDestination] = useState(defaultDestination || 'https://hooks.slack.com/services/T00/B00/X00');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ success: boolean; latencyMs: number; message: string } | null>(null);

  if (!isOpen) return null;

  const handleSendTest = async () => {
    setSending(true);
    setResult(null);
    try {
      const res = await fetch('/api/webhooks/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel,
          destination,
          incidentTitle: "Service 'api' health check failed (503 Service Unavailable)"
        })
      });
      const data = await res.json();
      setResult({
        success: data.success,
        latencyMs: data.latencyMs || 148,
        message: data.message || 'Webhook successfully delivered'
      });
      if (onWebhookDispatched) onWebhookDispatched();
    } catch (e: any) {
      setResult({
        success: false,
        latencyMs: 0,
        message: e.message || 'Network error delivering webhook'
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-5 border-b border-gray-800 bg-gray-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30">
              <Bell size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">ChatOps Webhook Simulator</h3>
              <p className="text-xs text-gray-400">Preview & dispatch interactive alerts to external incident channels</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Channel Selector */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'slack', label: 'Slack Webhook', desc: 'Block Kit Card' },
              { id: 'discord', label: 'Discord Webhook', desc: 'Rich Embed' },
              { id: 'pagerduty', label: 'PagerDuty v2', desc: 'Events API' }
            ].map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => setChannel(item.id as any)}
                className={`p-3 rounded-xl border text-left transition ${
                  channel === item.id 
                    ? 'bg-blue-600/20 border-blue-500 text-white shadow-md' 
                    : 'bg-gray-950 border-gray-800 text-gray-400 hover:bg-gray-800'
                }`}
              >
                <div className="text-xs font-bold">{item.label}</div>
                <div className="text-[10px] opacity-70 mt-0.5">{item.desc}</div>
              </button>
            ))}
          </div>

          {/* Webhook Endpoint Input */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Destination Webhook URL</label>
            <input 
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full bg-gray-950 border border-gray-700 rounded-xl p-2.5 text-xs text-white font-mono focus:ring-1 focus:ring-blue-500 outline-none"
            />
          </div>

          {/* Live Rich Card Preview */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-2">Simulated Notification Payload Preview</label>
            <div className="bg-gray-950 p-4 rounded-xl border border-gray-800 space-y-3 font-sans">
              <div className="border-l-4 border-red-500 pl-3 py-0.5 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">🚨 Sentinel Incident Alert</span>
                  <span className="text-[10px] px-2 py-0.2 rounded bg-red-600 text-white font-bold">CRITICAL</span>
                </div>
                <p className="text-xs text-red-300 font-semibold">Service 'api' health check failed for 5 consecutive minutes.</p>
                <p className="text-[11px] text-gray-400">Environment: <strong className="text-gray-200">Production-Alpha</strong> | Target: <strong className="text-gray-200">myapp-api:8000</strong></p>
              </div>

              {/* Interactive Slack Action Buttons Preview */}
              <div className="flex gap-2 pt-1">
                <button type="button" className="px-3 py-1 bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold rounded shadow">
                  Approve Restart
                </button>
                <button type="button" className="px-3 py-1 bg-gray-800 text-gray-300 text-[11px] rounded border border-gray-700">
                  Silence 30m
                </button>
              </div>
            </div>
          </div>

          {/* Result Alert */}
          {result && (
            <div className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${
              result.success 
                ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-200' 
                : 'bg-red-950/70 border-red-500/60 text-red-200'
            }`}>
              {result.success ? <CheckCircle size={16} className="text-emerald-400" /> : <AlertTriangle size={16} className="text-red-400" />}
              <span>{result.message} (Latency: {result.latencyMs}ms)</span>
            </div>
          )}

          {/* Action Footer */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs rounded-xl transition"
            >
              Close
            </button>
            <button
              onClick={handleSendTest}
              disabled={sending}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/30 flex items-center gap-2 transition disabled:opacity-50"
            >
              <Send size={14} className={sending ? 'animate-spin' : ''} />
              {sending ? 'Dispatching...' : 'Dispatch Test Alert'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
