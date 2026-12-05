import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export interface ActiveEdgeHighlight {
  edgeId: string;
  sourceNodeId: string;
  sourceHandleId?: string | null;
  targetNodeId: string;
  targetHandleId?: string | null;
  accentColor: string;
}

export interface HoveredPortRef {
  nodeId: string;
  portId: string;
  totalPorts: number;
}

interface PlanarEdgeHoverContextValue {
  activeEdge: ActiveEdgeHighlight | null;
  hoveredEdgeId: string | null;
  hoveredPort: HoveredPortRef | null;
  setHoveredEdge: (edge: ActiveEdgeHighlight | null) => void;
  clearHoveredEdge: (edgeId: string) => void;
  setHoveredPort: (port: HoveredPortRef | null) => void;
  clearHoveredPort: (nodeId: string, portId?: string) => void;
}

const PlanarEdgeHoverContext = createContext<PlanarEdgeHoverContextValue>({
  activeEdge: null,
  hoveredEdgeId: null,
  hoveredPort: null,
  setHoveredEdge: () => {},
  clearHoveredEdge: () => {},
  setHoveredPort: () => {},
  clearHoveredPort: () => {}
});

export const PlanarEdgeHoverProvider: React.FC<{
  selectedEdgeHighlight?: ActiveEdgeHighlight | null;
  children: React.ReactNode;
}> = ({ selectedEdgeHighlight = null, children }) => {
  const [hoveredEdge, setHoveredEdgeState] = useState<ActiveEdgeHighlight | null>(null);
  const [hoveredPort, setHoveredPortState] = useState<HoveredPortRef | null>(null);

  const setHoveredEdge = useCallback((edge: ActiveEdgeHighlight | null) => {
    setHoveredEdgeState(edge);
  }, []);

  const clearHoveredEdge = useCallback((edgeId: string) => {
    setHoveredEdgeState((prev) => (prev?.edgeId === edgeId ? null : prev));
  }, []);

  const setHoveredPort = useCallback((port: HoveredPortRef | null) => {
    setHoveredPortState(port);
  }, []);

  const clearHoveredPort = useCallback((nodeId: string, portId?: string) => {
    setHoveredPortState((prev) => {
      if (!prev || prev.nodeId !== nodeId) return prev;
      if (portId !== undefined && prev.portId !== portId) return prev;
      return null;
    });
  }, []);

  const activeEdge = hoveredEdge ?? selectedEdgeHighlight;

  const value = useMemo<PlanarEdgeHoverContextValue>(
    () => ({
      activeEdge,
      hoveredEdgeId: hoveredEdge?.edgeId ?? null,
      hoveredPort,
      setHoveredEdge,
      clearHoveredEdge,
      setHoveredPort,
      clearHoveredPort
    }),
    [activeEdge, hoveredEdge, hoveredPort, setHoveredEdge, clearHoveredEdge, setHoveredPort, clearHoveredPort]
  );

  return (
    <PlanarEdgeHoverContext.Provider value={value}>
      {children}
    </PlanarEdgeHoverContext.Provider>
  );
};

export function usePlanarEdgeHover(): PlanarEdgeHoverContextValue {
  return useContext(PlanarEdgeHoverContext);
}

export function isPortHighlightedForNode(
  activeEdge: ActiveEdgeHighlight | null,
  nodeId: string,
  portId: string,
  totalPortsOnNode: number
): boolean {
  if (!activeEdge) return false;
  const matchesSource =
    activeEdge.sourceNodeId === nodeId &&
    (activeEdge.sourceHandleId === portId ||
      (!activeEdge.sourceHandleId && totalPortsOnNode === 1));
  const matchesTarget =
    activeEdge.targetNodeId === nodeId &&
    (activeEdge.targetHandleId === portId ||
      (!activeEdge.targetHandleId && totalPortsOnNode === 1));
  return matchesSource || matchesTarget;
}

export function isNodeHighlightedByEdge(
  activeEdge: ActiveEdgeHighlight | null,
  nodeId: string
): boolean {
  if (!activeEdge) return false;
  return activeEdge.sourceNodeId === nodeId || activeEdge.targetNodeId === nodeId;
}

export function isEdgeHighlightedByPort(
  hoveredPort: HoveredPortRef | null,
  edge: {
    source: string;
    sourceHandle?: string | null;
    target: string;
    targetHandle?: string | null;
  }
): boolean {
  if (!hoveredPort) return false;
  const matchesSource =
    edge.source === hoveredPort.nodeId &&
    (edge.sourceHandle === hoveredPort.portId ||
      (!edge.sourceHandle && hoveredPort.totalPorts === 1));
  const matchesTarget =
    edge.target === hoveredPort.nodeId &&
    (edge.targetHandle === hoveredPort.portId ||
      (!edge.targetHandle && hoveredPort.totalPorts === 1));
  return matchesSource || matchesTarget;
}
