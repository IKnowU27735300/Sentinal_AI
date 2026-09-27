import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTopologyLayout } from '../useTopology';
import type { AgentConfiguration } from '../../types';

// Mock config
const mockConfig: AgentConfiguration = {
  projectName: 'Test Project',
  maintenanceWindow: {
    days: ['Sunday'],
    startTime: '02:00',
    endTime: '05:00',
    timezone: 'UTC',
  },
  services: [
    { id: 'svc-1', name: 'api', type: 'docker', details: 'API Service' },
    { id: 'svc-2', name: 'database', type: 'postgres', details: 'PostgreSQL' },
    { id: 'svc-3', name: 'custom-service', type: 'docker', details: 'Custom Service' },
    { id: 'svc-4', name: 'vercel-app', type: 'vercel', details: 'Vercel App' },
  ],
  notifications: { channel: 'email', destination: '', notifyOnWarning: false },
  autoRemediation: { restartService: true, triggerBackup: false, applyPatches: false, scaleInstances: false },
  sshKeyPath: '',
};

describe('useTopologyLayout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns base nodes with correct structure', () => {
    const { result } = renderHook(() => useTopologyLayout(mockConfig, 'prod-alpha'));

    expect(result.current.allNodes).toBeDefined();
    expect(Array.isArray(result.current.allNodes)).toBe(true);
    expect(result.current.allNodes.length).toBeGreaterThanOrEqual(5); // base nodes
  });

  it('includes core nodes: gateway, nginx, api, worker, db', () => {
    const { result } = renderHook(() => useTopologyLayout(mockConfig, 'prod-alpha'));

    const nodeIds = result.current.allNodes.map(n => n.id);
    expect(nodeIds).toContain('node-gateway');
    expect(nodeIds).toContain('node-nginx');
    expect(nodeIds).toContain('node-api');
    expect(nodeIds).toContain('node-worker');
    expect(nodeIds).toContain('node-db');
  });

  it('includes extra nodes from config services', () => {
    const { result } = renderHook(() => useTopologyLayout(mockConfig, 'prod-alpha'));

    const extraNode = result.current.allNodes.find(n => n.id === 'node-api');
    expect(extraNode).toBeDefined();
    expect(extraNode?.name).toBe('api');
    expect(extraNode?.type).toBe('docker');
  });

  it('returns wires connecting base nodes', () => {
    const { result } = renderHook(() => useTopologyLayout(mockConfig, 'prod-alpha'));

    expect(result.current.wires).toBeDefined();
    expect(Array.isArray(result.current.wires)).toBe(true);
    expect(result.current.wires.length).toBeGreaterThanOrEqual(5); // base wires
  });

  it('includes extra wires for extra services', () => {
    const { result } = renderHook(() => useTopologyLayout(mockConfig, 'prod-alpha'));

    const extraWire = result.current.wires.find(w => w.id.startsWith('w-extra-'));
    expect(extraWire).toBeDefined();
  });

  it('provides handlers for interaction', () => {
    const { result } = renderHook(() => useTopologyLayout(mockConfig, 'prod-alpha'));

    expect(typeof result.current.handleNodePointerDown).toBe('function');
    expect(typeof result.current.handleCanvasPointerDown).toBe('function');
    expect(typeof result.current.handlePointerMove).toBe('function');
    expect(typeof result.current.handlePointerUp).toBe('function');
    expect(typeof result.current.handleWheel).toBe('function');
    expect(typeof result.current.handleResetLayout).toBe('function');
    expect(typeof result.current.handleZoomIn).toBe('function');
    expect(typeof result.current.handleZoomOut).toBe('function');
    expect(typeof result.current.handleZoomReset).toBe('function');
  });

  it('provides renderWirePath function', () => {
    const { result } = renderHook(() => useTopologyLayout(mockConfig, 'prod-alpha'));

    expect(typeof result.current.renderWirePath).toBe('function');

    const wire = result.current.wires[0];
    const wireProps = result.current.renderWirePath(wire);
    expect(wireProps).toHaveProperty('pathD');
    expect(wireProps).toHaveProperty('strokeColor');
    expect(wireProps).toHaveProperty('midX');
    expect(wireProps).toHaveProperty('midY');
  });

  it('tracks selected node', () => {
    const { result } = renderHook(() => useTopologyLayout(mockConfig, 'prod-alpha'));

    expect(result.current.selectedNodeId).toBe('node-api');
    expect(result.current.selectedNode).toBeDefined();
    expect(result.current.selectedNode?.id).toBe('node-api');
  });

  it('allows changing selected node', () => {
    const { result } = renderHook(() => useTopologyLayout(mockConfig, 'prod-alpha'));

    act(() => {
      result.current.setSelectedNodeId('node-db');
    });

    expect(result.current.selectedNodeId).toBe('node-db');
    expect(result.current.selectedNode?.id).toBe('node-db');
  });

  it('provides zoom and pan state', () => {
    const { result } = renderHook(() => useTopologyLayout(mockConfig, 'prod-alpha'));

    expect(typeof result.current.zoom).toBe('number');
    expect(result.current.zoom).toBe(1.0);
    expect(result.current.pan).toEqual({ x: 0, y: 0 });
  });

  it('handles zoom changes', () => {
    const { result } = renderHook(() => useTopologyLayout(mockConfig, 'prod-alpha'));

    act(() => {
      result.current.handleZoomIn();
    });

    expect(result.current.zoom).toBeGreaterThan(1.0);
    expect(result.current.zoom).toBeLessThanOrEqual(2.2);

    act(() => {
      result.current.handleZoomOut();
    });

    expect(result.current.zoom).toBeLessThanOrEqual(1.0);
  });

  it('resets layout correctly', () => {
    const { result } = renderHook(() => useTopologyLayout(mockConfig, 'prod-alpha'));

    // Change zoom and pan
    act(() => {
      result.current.handleZoomIn();
      result.current.handleZoomIn();
    });

    // Reset
    act(() => {
      result.current.handleResetLayout();
    });

    expect(result.current.zoom).toBe(1.0);
    expect(result.current.pan).toEqual({ x: 0, y: 0 });
  });
});