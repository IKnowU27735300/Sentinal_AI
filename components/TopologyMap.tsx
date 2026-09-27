import React from 'react';
import { AgentConfiguration, ServiceHealthStatus } from '../types';
import { Globe, Server, Database, Cpu, ShieldAlert, CheckCircle, AlertTriangle, Terminal, RefreshCw, Activity, ArrowRight, Triangle, Hexagon, ZoomIn, ZoomOut, Maximize2, Move, Layers, Sparkles } from 'lucide-react';
import { useTopologyLayout } from '../hooks/useTopology';
import { Button, Badge } from '../components/ui';

interface TopologyMapProps {
  config: AgentConfiguration;
  onInspectLogs: (serviceName: string) => void;
}

export const TopologyMap: React.FC<TopologyMapProps> = ({ config, onInspectLogs }) => {
  const {
    positions,
    selectedNodeId,
    setSelectedNodeId,
    draggingNodeId,
    isPanning,
    zoom,
    pan,
    restarting,
    setRestarting,
    allNodes,
    wires,
    selectedNode,
    getNodePos,
    renderWirePath,
    handleNodePointerDown,
    handleCanvasPointerDown,
    handlePointerMove,
    handlePointerUp,
    handleWheel,
    handleResetLayout,
    handleZoomIn,
    handleZoomOut,
    handleZoomReset,
  } = useTopologyLayout(config, 'prod-alpha');

  return (
    <div className="space-y-6 select-none">
      {/* Header Bar */}
      <div className="bg-gray-800 p-6 rounded-2xl border border-gray-700 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
            <Activity className="text-blue-400" />
            Interactive Topology Map
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Tactile architecture canvas. Drag nodes to customize your topology layout. Elastic connection wires adapt in real time.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <Badge variant="success" dot size="sm">Healthy</Badge>
          <Badge variant="warning" dot size="sm">Degraded</Badge>
          <Badge variant="danger" dot size="sm" className="animate-ping">Critical Incident</Badge>
        </div>
      </div>

      {/* Main Layout: Canvas + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Interactive Canvas */}
        <div
          className={`lg:col-span-2 bg-gray-950 rounded-2xl border border-gray-800 shadow-2xl relative overflow-hidden h-[540px] flex items-center justify-center ${
            isPanning ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onWheel={handleWheel}
        >
          {/* Subtle Grid Background */}
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(#38bdf8 1px, transparent 1px)',
              backgroundSize: `${Math.round(24 * zoom)}px ${Math.round(24 * zoom)}px`,
              backgroundPosition: `${pan.x}px ${pan.y}px`,
            }}
          />

          {/* Floating Canvas Control Toolbar */}
          <div className="absolute top-4 left-4 z-20 flex items-center gap-2 bg-gray-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-gray-700/80 shadow-lg text-xs text-gray-300">
            <Move size={13} className="text-blue-400" />
            <span className="text-[11px] font-medium hidden sm:inline">Drag nodes • Scroll to zoom • Drag canvas to pan</span>
          </div>

          <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 bg-gray-900/90 backdrop-blur-md p-1.5 rounded-xl border border-gray-700/80 shadow-lg">
            <Button variant="ghost" size="sm" icon={<ZoomIn size={15} />} onClick={handleZoomIn} title="Zoom In" />
            <Button variant="ghost" size="sm" icon={<ZoomOut size={15} />} onClick={handleZoomOut} title="Zoom Out" />
            <Button variant="ghost" size="sm" onClick={handleZoomReset} title="Reset Zoom (100%)">
              {Math.round(zoom * 100)}%
            </Button>
            <div className="h-4 w-px bg-gray-700 mx-0.5" />
            <Button
              variant="primary"
              size="sm"
              icon={<RefreshCw size={12} />}
              onClick={handleResetLayout}
              title="Reset All Nodes to Default Layout"
            >
              Reset Layout
            </Button>
          </div>

          {/* SVG Canvas */}
          <svg
            className="w-full h-full"
            style={{ touchAction: 'none' }}
          >
            <defs>
              {/* Glowing Filters */}
              <filter id="glow-green" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
              <filter id="glow-red" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="8" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
              <filter id="glow-amber" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>

              {/* Wire Gradients */}
              <linearGradient id="wire-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.8" />
                <stop offset="50%" stopColor="#60a5fa" stopOpacity="1" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.8" />
              </linearGradient>

              <linearGradient id="wire-critical" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#ef4444" stopOpacity="0.5" />
              </linearGradient>
            </defs>

            {/* Transform Container with Pan & Zoom */}
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* Render Elastic Wires */}
              {wires.map(wire => {
                const wireProps = renderWirePath(wire);
                return (
                  <g key={wire.id}>
                    <path
                      d={wireProps.pathD}
                      fill="none"
                      stroke={wireProps.strokeColor}
                      strokeWidth={wireProps.strokeWidth}
                      strokeDasharray={wireProps.dashArray}
                      className={wireProps.speedClass}
                    />
                    {wireProps.latency && (
                      <g transform={`translate(${wireProps.midX}, ${wireProps.midY})`}>
                        <rect x="-28" y="-10" width="56" height="18" rx="9" fill="#090d16" stroke="#1e293b" strokeWidth="1" />
                        <text
                          y="3"
                          fill={wireProps.textColor}
                          fontSize="10"
                          fontWeight={wireProps.isCritical ? "bold" : "normal"}
                          textAnchor="middle"
                          fontFamily="monospace"
                          className="select-none pointer-events-none"
                        >
                          {wireProps.latency}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Render Draggable Nodes */}
              {allNodes.map(node => {
                const pos = getNodePos(node.id);
                const isSelected = node.id === selectedNodeId;
                const isDragging = node.id === draggingNodeId;
                const isCritical = node.status === 'critical';
                const isWarning = node.status === 'warning';

                let ringColor = '#10b981';
                let filter = 'url(#glow-green)';
                if (isCritical) {
                  ringColor = '#ef4444';
                  filter = 'url(#glow-red)';
                } else if (isWarning) {
                  ringColor = '#f59e0b';
                  filter = 'url(#glow-amber)';
                }

                return (
                  <g
                    key={node.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onPointerDown={(e) => handleNodePointerDown(e, node.id)}
                    className={`transition-shadow ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                  >
                    {/* Outer Pulsing Ring for Critical Node */}
                    {isCritical && (
                      <circle r="44" fill="none" stroke="#ef4444" strokeWidth="2" opacity="0.6">
                        <animate attributeName="r" values="36;50;36" dur="2s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0.8;0.1;0.8" dur="2s" repeatCount="indefinite" />
                      </circle>
                    )}

                    {/* Outer Elevation Ring on Drag / Select */}
                    {(isSelected || isDragging) && (
                      <circle
                        r="40"
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                        className="animate-spin"
                        style={{ animationDuration: '8s' }}
                      />
                    )}

                    {/* Node Background Disc */}
                    <circle
                      r={isSelected || isDragging ? "36" : "32"}
                      fill="#0f172a"
                      stroke={isDragging ? "#38bdf8" : ringColor}
                      strokeWidth={isSelected || isDragging ? "3.5" : "2.5"}
                      filter={filter}
                    />

                    {/* Icon Indicator */}
                    <foreignObject x="-14" y="-14" width="28" height="28" className="pointer-events-none">
                      <div className="w-full h-full flex items-center justify-center text-white">
                        {node.type === 'Cloud' && <Globe size={18} className="text-blue-400" />}
                        {node.type === 'nginx' && <Server size={18} className="text-emerald-400" />}
                        {node.type === 'docker' && <Cpu size={18} className="text-red-400" />}
                        {node.type === 'systemd' && <Activity size={18} className="text-blue-400" />}
                        {node.type === 'postgres' && <Database size={18} className="text-amber-400" />}
                        {node.type === 'vercel' && <Triangle size={17} className="fill-current text-white" />}
                        {node.type === 'render' && <Hexagon size={18} className="text-emerald-400" />}
                        {node.type !== 'Cloud' && node.type !== 'nginx' && node.type !== 'docker' && node.type !== 'systemd' && node.type !== 'postgres' && node.type !== 'vercel' && node.type !== 'render' && <Server size={18} className="text-blue-400" />}
                      </div>
                    </foreignObject>

                    {/* Node Label Below */}
                    <text
                      y="52"
                      fill="#ffffff"
                      fontSize="13"
                      fontWeight="bold"
                      textAnchor="middle"
                      className="select-none pointer-events-none"
                    >
                      {node.name}
                    </text>
                    <text
                      y="67"
                      fill="#94a3b8"
                      fontSize="10"
                      textAnchor="middle"
                      className="select-none pointer-events-none font-mono"
                    >
                      {node.type}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* Selected Node Details & Live Actions Panel */}
        <div className="bg-gray-800 p-6 rounded-2xl border border-gray-700 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-gray-700">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-blue-400">Node Inspector</span>
                <h3 className="text-xl font-bold text-white flex items-center gap-2 mt-0.5">
                  {selectedNode.name}
                  <Badge
                    variant={selectedNode.status === 'critical' ? 'danger' : selectedNode.status === 'warning' ? 'warning' : 'success'}
                    size="sm"
                  >
                    {selectedNode.status}
                  </Badge>
                </h3>
              </div>
              <div className="p-3 bg-gray-900 rounded-xl border border-gray-700">
                {selectedNode.type === 'docker' && <Cpu className="text-red-400" size={24} />}
                {selectedNode.type === 'nginx' && <Server className="text-emerald-400" size={24} />}
                {selectedNode.type === 'postgres' && <Database className="text-amber-400" size={24} />}
                {selectedNode.type === 'systemd' && <Activity className="text-blue-400" size={24} />}
                {selectedNode.type === 'Cloud' && <Globe className="text-blue-400" size={24} />}
                {selectedNode.type === 'vercel' && <Triangle className="fill-current text-white" size={22} />}
                {selectedNode.type === 'render' && <Hexagon className="text-emerald-400" size={24} />}
                {selectedNode.type !== 'docker' && selectedNode.type !== 'nginx' && selectedNode.type !== 'postgres' && selectedNode.type !== 'systemd' && selectedNode.type !== 'Cloud' && selectedNode.type !== 'vercel' && selectedNode.type !== 'render' && <Server className="text-blue-400" size={24} />}
              </div>
            </div>

            <p className="text-xs text-gray-300 mt-3 leading-relaxed">{selectedNode.role}</p>

            {/* Coordinates and position readout */}
            <div className="mt-3 flex items-center gap-2 text-[11px] font-mono text-gray-400 bg-gray-900/60 px-3 py-1.5 rounded-lg border border-gray-700/60">
              <Move size={12} className="text-blue-400" />
              <span>Canvas Position: X: {getNodePos(selectedNode.id).x}px, Y: {getNodePos(selectedNode.id).y}px</span>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="bg-gray-900 p-3 rounded-xl border border-gray-700/80">
                <span className="text-[10px] uppercase text-gray-400 font-semibold block">CPU Load</span>
                <span className={`text-lg font-bold ${selectedNode.cpu > 80 ? 'text-red-400' : 'text-white'}`}>
                  {selectedNode.cpu}%
                </span>
              </div>
              <div className="bg-gray-900 p-3 rounded-xl border border-gray-700/80">
                <span className="text-[10px] uppercase text-gray-400 font-semibold block">Memory</span>
                <span className="text-lg font-bold text-white">{selectedNode.memory}</span>
              </div>
              <div className="bg-gray-900 p-3 rounded-xl border border-gray-700/80">
                <span className="text-[10px] uppercase text-gray-400 font-semibold block">Latency</span>
                <span className={`text-lg font-bold ${selectedNode.latency.includes('5200') ? 'text-red-400' : 'text-emerald-400'}`}>
                  {selectedNode.latency}
                </span>
              </div>
              <div className="bg-gray-900 p-3 rounded-xl border border-gray-700/80">
                <span className="text-[10px] uppercase text-gray-400 font-semibold block">Type</span>
                <span className="text-lg font-bold text-white capitalize">{selectedNode.type}</span>
              </div>
            </div>

            {selectedNode.status === 'critical' && (
              <div className="mt-4 p-3.5 bg-red-950/60 border border-red-500/50 rounded-xl flex items-start gap-3 text-xs text-red-200">
                <AlertTriangle className="text-red-400 flex-shrink-0 mt-0.5" size={18} />
                <div>
                  <strong>Health Check Unresponsive</strong>: Service '{selectedNode.name}' has failed HTTP probes for 5 minutes. Immediate container restart recommended.
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 mt-6 pt-4 border-t border-gray-700">
            <Button
              variant="secondary"
              fullWidth
              icon={<Terminal size={15} />}
              onClick={() => onInspectLogs(selectedNode.name)}
            >
              Inspect Live Logs
            </Button>

            {selectedNode.status === 'critical' && (
              <Button
                variant="danger"
                fullWidth
                icon={restarting ? <RefreshCw size={15} className="animate-spin" /> : <RefreshCw size={15} />}
                onClick={() => setRestarting(selectedNode.name)}
                disabled={Boolean(restarting)}
              >
                {restarting ? 'Restarting Container...' : 'Restart Service Immediately'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};