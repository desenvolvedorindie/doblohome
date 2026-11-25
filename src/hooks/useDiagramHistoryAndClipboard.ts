import { useCallback, useEffect, useRef, useState } from 'react';
import type { Edge, Node } from '@xyflow/react';

export interface DiagramSnapshot<TNodeData extends Record<string, unknown>, TEdgeData extends Record<string, unknown>> {
  nodes: Node<TNodeData>[];
  edges: Edge<TEdgeData>[];
}

export interface PushHistoryOptions {
  coalesceKey?: string;
  coalesceMs?: number;
}

interface UseDiagramHistoryAndClipboardParams<
  TNodeData extends Record<string, unknown>,
  TEdgeData extends Record<string, unknown>
> {
  nodes: Node<TNodeData>[];
  edges: Edge<TEdgeData>[];
  setNodes: React.Dispatch<React.SetStateAction<Node<TNodeData>[]>>;
  setEdges: React.Dispatch<React.SetStateAction<Edge<TEdgeData>[]>>;
  selectedNodeId: string | null;
  setSelectedNodeId: React.Dispatch<React.SetStateAction<string | null>>;
  setSelectedEdgeId: React.Dispatch<React.SetStateAction<string | null>>;
  nodeIdPrefix: string;
  edgeIdPrefix: string;
  recalculateEdges: (
    nodes: Node<TNodeData>[],
    edges: Edge<TEdgeData>[]
  ) => Edge<TEdgeData>[];
  flashToast?: (msg: string) => void;
  maxHistory?: number;
}

function deepClone<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value));
}

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return (
    el.tagName === 'INPUT' ||
    el.tagName === 'TEXTAREA' ||
    el.tagName === 'SELECT' ||
    el.isContentEditable
  );
}

export function useDiagramHistoryAndClipboard<
  TNodeData extends Record<string, unknown>,
  TEdgeData extends Record<string, unknown>
>({
  nodes,
  edges,
  setNodes,
  setEdges,
  selectedNodeId,
  setSelectedNodeId,
  setSelectedEdgeId,
  nodeIdPrefix,
  edgeIdPrefix,
  recalculateEdges,
  flashToast,
  maxHistory = 50
}: UseDiagramHistoryAndClipboardParams<TNodeData, TEdgeData>) {
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  const selectedNodeIdRef = useRef(selectedNodeId);

  nodesRef.current = nodes;
  edgesRef.current = edges;
  selectedNodeIdRef.current = selectedNodeId;

  const pastRef = useRef<DiagramSnapshot<TNodeData, TEdgeData>[]>([]);
  const futureRef = useRef<DiagramSnapshot<TNodeData, TEdgeData>[]>([]);
  const lastPushRef = useRef<{ key: string; time: number } | null>(null);

  const clipboardRef = useRef<DiagramSnapshot<TNodeData, TEdgeData> | null>(null);
  const pasteCountRef = useRef<number>(0);

  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [hasClipboard, setHasClipboard] = useState(false);

  const syncHistoryFlags = useCallback(() => {
    setCanUndo(pastRef.current.length > 0);
    setCanRedo(futureRef.current.length > 0);
  }, []);

  const pushHistory = useCallback(
    (options?: PushHistoryOptions) => {
      const now = Date.now();
      if (
        options?.coalesceKey &&
        lastPushRef.current &&
        lastPushRef.current.key === options.coalesceKey &&
        now - lastPushRef.current.time < (options.coalesceMs ?? 500)
      ) {
        lastPushRef.current.time = now;
        return;
      }

      const snapshot: DiagramSnapshot<TNodeData, TEdgeData> = {
        nodes: deepClone(nodesRef.current),
        edges: deepClone(edgesRef.current)
      };

      const nextPast = [...pastRef.current, snapshot];
      if (nextPast.length > maxHistory) {
        nextPast.splice(0, nextPast.length - maxHistory);
      }
      pastRef.current = nextPast;
      futureRef.current = [];
      lastPushRef.current = options?.coalesceKey
        ? { key: options.coalesceKey, time: now }
        : null;
      syncHistoryFlags();
    },
    [maxHistory, syncHistoryFlags]
  );

  const undo = useCallback(() => {
    if (pastRef.current.length === 0) return;

    const currentSnapshot: DiagramSnapshot<TNodeData, TEdgeData> = {
      nodes: deepClone(nodesRef.current),
      edges: deepClone(edgesRef.current)
    };
    const previous = pastRef.current[pastRef.current.length - 1];
    pastRef.current = pastRef.current.slice(0, -1);
    futureRef.current = [currentSnapshot, ...futureRef.current].slice(0, maxHistory);
    lastPushRef.current = null;

    const restoredNodes = deepClone(previous.nodes);
    const restoredEdges = recalculateEdges(restoredNodes, deepClone(previous.edges));

    setNodes(restoredNodes);
    setEdges(restoredEdges);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    syncHistoryFlags();
    flashToast?.('↶ Ação desfeita');
  }, [maxHistory, recalculateEdges, setNodes, setEdges, setSelectedNodeId, setSelectedEdgeId, syncHistoryFlags, flashToast]);

  const redo = useCallback(() => {
    if (futureRef.current.length === 0) return;

    const currentSnapshot: DiagramSnapshot<TNodeData, TEdgeData> = {
      nodes: deepClone(nodesRef.current),
      edges: deepClone(edgesRef.current)
    };
    const next = futureRef.current[0];
    futureRef.current = futureRef.current.slice(1);
    pastRef.current = [...pastRef.current, currentSnapshot].slice(-maxHistory);
    lastPushRef.current = null;

    const restoredNodes = deepClone(next.nodes);
    const restoredEdges = recalculateEdges(restoredNodes, deepClone(next.edges));

    setNodes(restoredNodes);
    setEdges(restoredEdges);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    syncHistoryFlags();
    flashToast?.('↷ Ação refeita');
  }, [maxHistory, recalculateEdges, setNodes, setEdges, setSelectedNodeId, setSelectedEdgeId, syncHistoryFlags, flashToast]);

  const getSelectedNodes = useCallback(() => {
    const currentNodes = nodesRef.current;
    const activeNodeId = selectedNodeIdRef.current;
    return currentNodes.filter((n) => n.selected || (activeNodeId != null && n.id === activeNodeId));
  }, []);

  const copySelection = useCallback(() => {
    const selectedNodes = getSelectedNodes();
    if (selectedNodes.length === 0) {
      flashToast?.('Selecione ao menos um componente para copiar');
      return false;
    }

    const selectedIds = new Set(selectedNodes.map((n) => n.id));
    const internalEdges = edgesRef.current.filter(
      (e) => selectedIds.has(e.source) && selectedIds.has(e.target)
    );

    clipboardRef.current = {
      nodes: deepClone(selectedNodes),
      edges: deepClone(internalEdges)
    };
    pasteCountRef.current = 0;
    setHasClipboard(true);
    flashToast?.(`📋 ${selectedNodes.length} componente(s) copiado(s)`);
    return true;
  }, [getSelectedNodes, flashToast]);

  const cutSelection = useCallback(() => {
    const selectedNodes = getSelectedNodes();
    if (selectedNodes.length === 0) {
      flashToast?.('Selecione ao menos um componente para recortar');
      return false;
    }

    const selectedIds = new Set(selectedNodes.map((n) => n.id));
    const internalEdges = edgesRef.current.filter(
      (e) => selectedIds.has(e.source) && selectedIds.has(e.target)
    );

    clipboardRef.current = {
      nodes: deepClone(selectedNodes),
      edges: deepClone(internalEdges)
    };
    pasteCountRef.current = 0;
    setHasClipboard(true);

    pushHistory();

    const remainingNodes = nodesRef.current.filter((n) => !selectedIds.has(n.id));
    const remainingEdges = recalculateEdges(
      remainingNodes,
      edgesRef.current.filter((e) => !selectedIds.has(e.source) && !selectedIds.has(e.target))
    );

    setNodes(remainingNodes);
    setEdges(remainingEdges);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    flashToast?.(`✂️ ${selectedNodes.length} componente(s) recortado(s)`);
    return true;
  }, [getSelectedNodes, pushHistory, recalculateEdges, setNodes, setEdges, setSelectedNodeId, setSelectedEdgeId, flashToast]);

  const pasteClipboard = useCallback(() => {
    const clip = clipboardRef.current;
    if (!clip || clip.nodes.length === 0) return false;

    pushHistory();

    pasteCountRef.current += 1;
    const offset = pasteCountRef.current * 36;
    const stamp = Date.now();
    const idMap = new Map<string, string>();

    const pastedNodes: Node<TNodeData>[] = clip.nodes.map((n, idx) => {
      const newId = `${nodeIdPrefix}_${stamp}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
      idMap.set(n.id, newId);
      const cloned = deepClone(n);
      return {
        ...cloned,
        id: newId,
        position: {
          x: cloned.position.x + offset,
          y: cloned.position.y + offset
        },
        selected: true
      };
    });

    const pastedEdges: Edge<TEdgeData>[] = clip.edges
      .filter((e) => idMap.has(e.source) && idMap.has(e.target))
      .map((e, idx) => {
        const cloned = deepClone(e);
        return {
          ...cloned,
          id: `${edgeIdPrefix}_${stamp}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          source: idMap.get(e.source)!,
          target: idMap.get(e.target)!,
          selected: true
        };
      });

    const nextNodes = [
      ...nodesRef.current.map((n) => (n.selected ? { ...n, selected: false } : n)),
      ...pastedNodes
    ];
    const rawNextEdges = [
      ...edgesRef.current.map((e) => (e.selected ? { ...e, selected: false } : e)),
      ...pastedEdges
    ];
    const nextEdges = recalculateEdges(nextNodes, rawNextEdges);

    setNodes(nextNodes);
    setEdges(nextEdges);
    setSelectedNodeId(pastedNodes.length === 1 ? pastedNodes[0].id : null);
    setSelectedEdgeId(null);
    flashToast?.(`📌 ${pastedNodes.length} componente(s) colado(s)`);
    return true;
  }, [pushHistory, nodeIdPrefix, edgeIdPrefix, recalculateEdges, setNodes, setEdges, setSelectedNodeId, setSelectedEdgeId, flashToast]);

  const selectAll = useCallback(() => {
    setNodes((prev) => prev.map((n) => ({ ...n, selected: true })));
    setEdges((prev) => prev.map((ed) => ({ ...ed, selected: true })));
  }, [setNodes, setEdges]);

  const handleNodeDragStart = useCallback(() => {
    pushHistory();
  }, [pushHistory]);

  // Atalhos globais de teclado do diagrama: Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y, Ctrl+C, Ctrl+X, Ctrl+V, Ctrl+A
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (isEditableTarget(e.target)) return;

      const key = e.key.toLowerCase();

      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault();
        redo();
      } else if (key === 'c') {
        e.preventDefault();
        copySelection();
      } else if (key === 'x') {
        e.preventDefault();
        cutSelection();
      } else if (key === 'v') {
        e.preventDefault();
        pasteClipboard();
      } else if (key === 'a') {
        e.preventDefault();
        selectAll();
      }
    };

    const handleEditorAction = (e: Event) => {
      const custom = e as CustomEvent<{ action: string }>;
      const act = custom.detail?.action;
      if (act === 'undo') undo();
      else if (act === 'redo') redo();
      else if (act === 'copy') copySelection();
      else if (act === 'cut') cutSelection();
      else if (act === 'paste') pasteClipboard();
      else if (act === 'selectAll') selectAll();
      else if (act === 'deselect') {
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
        setNodes((nds) => nds.map((n) => (n.selected ? { ...n, selected: false } : n)));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('editor-action', handleEditorAction);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('editor-action', handleEditorAction);
    };
  }, [undo, redo, copySelection, cutSelection, pasteClipboard, selectAll, setNodes, setSelectedEdgeId, setSelectedNodeId]);

  const hasSelection =
    nodes.some((n) => n.selected) || selectedNodeId !== null;

  return {
    canUndo,
    canRedo,
    hasClipboard,
    hasSelection,
    pushHistory,
    undo,
    redo,
    copySelection,
    cutSelection,
    pasteClipboard,
    selectAll,
    handleNodeDragStart
  };
}
