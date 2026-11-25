import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export interface ActiveEdgeHighlight {
  edgeId: string;
  sourceNodeId: string;
  sourceHandleId?: string | null;
  targetNodeId: string;
  targetHandleId?: string | null;
  accentColor: string;
}

interface PlanarEdgeHoverContextValue {
  activeEdge: ActiveEdgeHighlight | null;
  hoveredEdgeId: string | null;
  setHoveredEdge: (edge: ActiveEdgeHighlight | null) => void;
  clearHoveredEdge: (edgeId: string) => void;
}

const PlanarEdgeHoverContext = createContext<PlanarEdgeHoverContextValue>({
  activeEdge: null,
  hoveredEdgeId: null,
  setHoveredEdge: () => {},
  clearHoveredEdge: () => {}
});

export const PlanarEdgeHoverProvider: React.FC<{
  selectedEdgeHighlight?: ActiveEdgeHighlight | null;
  children: React.ReactNode;
}> = ({ selectedEdgeHighlight = null, children }) => {
  const [hoveredEdge, setHoveredEdgeState] = useState<ActiveEdgeHighlight | null>(null);

  const setHoveredEdge = useCallback((edge: ActiveEdgeHighlight | null) => {
    setHoveredEdgeState(edge);
  }, []);

  const clearHoveredEdge = useCallback((edgeId: string) => {
    setHoveredEdgeState((prev) => (prev?.edgeId === edgeId ? null : prev));
  }, []);

  const activeEdge = hoveredEdge ?? selectedEdgeHighlight;

  const value = useMemo<PlanarEdgeHoverContextValue>(
    () => ({
      activeEdge,
      hoveredEdgeId: hoveredEdge?.edgeId ?? null,
      setHoveredEdge,
      clearHoveredEdge
    }),
    [activeEdge, hoveredEdge, setHoveredEdge, clearHoveredEdge]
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
