import { useState, useEffect, useCallback, useMemo } from 'react';
import type { AgentConfiguration, ServiceHealthStatus, ServiceConfig } from '../types';

export interface TopologyNode {
  id: string;
  name: string;
  type: string;
  role: string;
  defaultX: number;
  defaultY: number;
  status: ServiceHealthStatus;
  latency: string;
  cpu: number;
  memory: string;
}

export interface TopologyWire {
  id: string;
  from: string;
  to: string;
  latency?: string;
  isCritical?: boolean;
  isFailing?: boolean;
  speedClass?: string;
}

const BASE_NODES: Omit<TopologyNode, 'status' | 'latency' | 'cpu' | 'memory'>[] = [
  {
    id: 'node-gateway',
    name: 'Internet Gateway',
    type: 'Cloud',
    role: 'Traffic Ingress & DDoS Protection',
    defaultX: 120,
    defaultY: 180,
  },
  {
    id: 'node-nginx',
    name: 'frontend',
    type: 'nginx',
    role: 'Reverse Proxy & Static Web Server',
    defaultX: 360,
    defaultY: 180,
  },
  {
    id: 'node-api',
    name: 'api',
    type: 'docker',
    role: 'Core Business API (myapp-api:8000)',
    defaultX: 620,
    defaultY: 110,
  },
  {
    id: 'node-worker',
    name: 'sentinel-worker',
    type: 'systemd',
    role: 'Background Remediation Worker',
    defaultX: 620,
    defaultY: 260,
  },
  {
    id: 'node-db',
    name: 'database',
    type: 'postgres',
    role: 'Primary Relational DB (port 5432)',
    defaultX: 880,
    defaultY: 180,
  },
];

const BASE_WIRES: TopologyWire[] = [
  { id: 'w-gw-nginx', from: 'node-gateway', to: 'node-nginx', latency: '4ms', speedClass: 'animate-[dash_1s_linear_infinite]' },
  { id: 'w-nginx-api', from: 'node-nginx', to: 'node-api', latency: '5200ms (!)', isCritical: true, speedClass: 'animate-[dash_0.6s_linear_infinite]' },
  { id: 'w-nginx-worker', from: 'node-nginx', to: 'node-worker', latency: '8ms', speedClass: 'animate-[dash_2s_linear_infinite]' },
  { id: 'w-api-db', from: 'node-api', to: 'node-db', latency: 'Pool Timeout', isFailing: true },
  { id: 'w-worker-db', from: 'node-worker', to: 'node-db', latency: '12ms', speedClass: 'animate-[dash_2.5s_linear_infinite]' },
];

const CORE_SERVICE_NAMES = ['frontend', 'api', 'database', 'sentinel-worker'];

function getServiceMetrics(service: ServiceConfig, isStaging: boolean, isDR: boolean) {
  const isApi = service.name === 'api';
  const isDb = service.name === 'database';
  const isVercel = service.type === 'vercel';
  const isRender = service.type === 'render';

  let status: ServiceHealthStatus = 'healthy';
  let cpu = Math.round(18 + Math.random() * 15);
  let mem = Math.round(256 + Math.random() * 50);
  let latency = Math.round(4 + Math.random() * 8);

  if (isStaging || isDR) {
    status = 'healthy';
    cpu = 15;
    latency = 12;
  } else if (isApi) {
    status = 'critical';
    cpu = 94;
    mem = 1420;
    latency = 5200;
  } else if (isDb) {
    status = 'warning';
    cpu = 48;
    mem = 2048;
    latency = 45;
  } else if (isVercel) {
    status = 'healthy';
    cpu = Math.round(8 + Math.random() * 6);
    mem = 128;
    latency = Math.round(18 + Math.random() * 12);
  } else if (isRender) {
    status = 'healthy';
    cpu = Math.round(14 + Math.random() * 10);
    mem = 384;
    latency = Math.round(24 + Math.random() * 14);
  }

  return { status, cpu, mem, latency };
}

function getNodeTypeConfig(type: string) {
  const configs: Record<string, { latency: string; cpu: number; memory: string }> = {
    Cloud: { latency: '2ms', cpu: 12, memory: '512 MB' },
    nginx: { latency: '4ms', cpu: 24, memory: '384 MB' },
    docker: { latency: '5200ms', cpu: 94, memory: '1.42 GB' },
    systemd: { latency: '8ms', cpu: 18, memory: '256 MB' },
    postgres: { latency: '45ms', cpu: 48, memory: '2.04 GB' },
    vercel: { latency: '22ms', cpu: 12, memory: '128 MB' },
    render: { latency: '28ms', cpu: 18, memory: '384 MB' },
  };
  return configs[type] || { latency: '18ms', cpu: 22, memory: '512 MB' };
}

export function useTopologyLayout(config: AgentConfiguration, environment: string) {
  const isStaging = environment === 'staging-eu';
  const isDR = environment === 'dr-us-west';

  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [selectedNodeId, setSelectedNodeId] = useState('node-api');
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1.0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [restarting, setRestarting] = useState<string | null>(null);

  const allNodes = useMemo((): TopologyNode[] => {
    const extraServices = (config.services || []).filter(
      s => !CORE_SERVICE_NAMES.includes(s.name.toLowerCase())
    );

    const extraNodes: TopologyNode[] = extraServices.map((s, idx) => {
      const isVercel = s.type === 'vercel';
      const isRender = s.type === 'render';
      const metrics = getServiceMetrics(s, isStaging, isDR);
      const typeConfig = getNodeTypeConfig(s.type);

      return {
        id: `node-${s.name.toLowerCase().replace(/[^a-z0-9_-]/g, '-')}`,
        name: s.name,
        type: s.type,
        role: s.details || (isVercel ? 'Vercel Production Deployment' : isRender ? 'Render Web Service' : 'Monitored Service'),
        defaultX: 380 + (idx % 2 === 0 ? 0 : 260),
        defaultY: 360 + Math.floor(idx / 2) * 80,
        status: metrics.status,
        latency: typeConfig.latency,
        cpu: metrics.cpu,
        memory: typeConfig.memory,
      };
    });

    const baseNodesWithMetrics: TopologyNode[] = BASE_NODES.map(base => {
      const service = config.services?.find(s => s.name === base.name);
      const metrics = service ? getServiceMetrics(service, isStaging, isDR) : { status: 'healthy' as ServiceHealthStatus, cpu: 0, mem: 0, latency: 0 };
      const typeConfig = getNodeTypeConfig(base.type);

      return {
        ...base,
        status: metrics.status || 'healthy',
        latency: metrics.latency || typeConfig.latency,
        cpu: metrics.cpu || typeConfig.cpu,
        memory: typeConfig.memory,
      };
    });

    return [...baseNodesWithMetrics, ...extraNodes];
  }, [config.services, environment]);

  const extraWires = useMemo((): TopologyWire[] => {
    const extraServices = (config.services || []).filter(
      s => !CORE_SERVICE_NAMES.includes(s.name.toLowerCase())
    );

    return extraServices.map(extra => ({
      id: `w-extra-${extra.name.toLowerCase().replace(/[^a-z0-9_-]/g, '-')}`,
      from: extra.type === 'vercel' || extra.type === 'render' ? 'node-gateway' : 'node-nginx',
      to: `node-${extra.name.toLowerCase().replace(/[^a-z0-9_-]/g, '-')}`,
      latency: extra.type === 'vercel' ? '22ms' : extra.type === 'render' ? '28ms' : '18ms',
      speedClass: 'animate-[dash_1.8s_linear_infinite]',
    }));
  }, [config.services]);

  const wires = useMemo(() => [...BASE_WIRES, ...extraWires], [extraWires]);

  useEffect(() => {
    setPositions(prev => {
      const next = { ...prev };
      let changed = false;
      allNodes.forEach(node => {
        if (!next[node.id]) {
          next[node.id] = { x: node.defaultX, y: node.defaultY };
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [allNodes]);

  const getNodePos = useCallback((id: string) => {
    return positions[id] || {
      x: allNodes.find(n => n.id === id)?.defaultX || 200,
      y: allNodes.find(n => n.id === id)?.defaultY || 200,
    };
  }, [positions, allNodes]);

  const handleNodePointerDown = useCallback((e: React.PointerEvent, nodeId: string) => {
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    setSelectedNodeId(nodeId);
    setDraggingNodeId(nodeId);

    const pos = getNodePos(nodeId);
    setDragOffset({
      x: e.clientX - (pos.x * zoom + pan.x),
      y: e.clientY - (pos.y * zoom + pan.y),
    });
  }, [getNodePos, zoom, pan]);

  const handleCanvasPointerDown = useCallback((e: React.PointerEvent) => {
    if (e.button !== 0) return;
    setIsPanning(true);
    setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  }, [pan]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (draggingNodeId) {
      const newX = Math.round((e.clientX - dragOffset.x - pan.x) / zoom);
      const newY = Math.round((e.clientY - dragOffset.y - pan.y) / zoom);
      setPositions(prev => ({ ...prev, [draggingNodeId]: { x: newX, y: newY } }));
    } else if (isPanning) {
      setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
    }
  }, [draggingNodeId, dragOffset, pan, zoom, isPanning, panStart]);

  const handlePointerUp = useCallback(() => {
    setDraggingNodeId(null);
    setIsPanning(false);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
    setZoom(prev => Math.min(2.2, Math.max(0.45, prev * zoomFactor)));
  }, []);

  const handleResetLayout = useCallback(() => {
    const fresh: Record<string, { x: number; y: number }> = {};
    allNodes.forEach(n => {
      fresh[n.id] = { x: n.defaultX, y: n.defaultY };
    });
    setPositions(fresh);
    setZoom(1.0);
    setPan({ x: 0, y: 0 });
  }, [allNodes]);

  const handleZoomIn = useCallback(() => setZoom(prev => Math.min(2.2, prev + 0.15)), []);
  const handleZoomOut = useCallback(() => setZoom(prev => Math.max(0.45, prev - 0.15)), []);
  const handleZoomReset = useCallback(() => { setZoom(1.0); setPan({ x: 0, y: 0 }); }, []);

  const renderWirePath = useCallback((wire: TopologyWire) => {
    const p1 = getNodePos(wire.from);
    const p2 = getNodePos(wire.to);

    const dx = Math.abs(p2.x - p1.x) * 0.5;
    const dy = (p2.y - p1.y) * 0.1;
    const pathD = `M ${p1.x} ${p1.y} C ${p1.x + (p2.x >= p1.x ? dx : -dx)} ${p1.y + dy}, ${p2.x - (p2.x >= p1.x ? dx : -dx)} ${p2.y - dy}, ${p2.x} ${p2.y}`;

    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;

    let strokeColor = "url(#wire-gradient)";
    let strokeWidth = "2.5";
    let dashArray = "6 6";
    let textColor = "#94a3b8";

    if (wire.isCritical) {
      strokeColor = "url(#wire-critical)";
      strokeWidth = "3.5";
      dashArray = "4 4";
      textColor = "#f87171";
    } else if (wire.isFailing) {
      strokeColor = "#ef4444";
      strokeWidth = "3";
      dashArray = "5 5";
      textColor = "#f87171";
    }

    return {
      pathD,
      strokeColor,
      strokeWidth,
      dashArray,
      speedClass: wire.speedClass,
      midX,
      midY,
      textColor,
      latency: wire.latency,
      isCritical: wire.isCritical,
      isFailing: wire.isFailing,
    };
  }, [getNodePos]);

  const selectedNode = allNodes.find(n => n.id === selectedNodeId) || allNodes[2];

  return {
    // State
    positions,
    selectedNodeId,
    setSelectedNodeId,
    draggingNodeId,
    isPanning,
    zoom,
    pan,
    restarting,
    setRestarting,
    // Computed
    allNodes,
    wires,
    selectedNode,
    getNodePos,
    renderWirePath,
    // Handlers
    handleNodePointerDown,
    handleCanvasPointerDown,
    handlePointerMove,
    handlePointerUp,
    handleWheel,
    handleResetLayout,
    handleZoomIn,
    handleZoomOut,
    handleZoomReset,
  };
}