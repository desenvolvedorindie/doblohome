import React, { useCallback, useEffect, useMemo } from 'react';
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  SelectionMode
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useSolar } from '../../context/SolarContext';
import { FLUID_META, HydraulicNodeData } from '../../types/hydraulicPlanar';
import { HydraulicSchematicNode } from './HydraulicSchematicNode';
import { HydraulicPipeEdge } from './HydraulicPipeEdge';
import { HydraulicPaletteSidebar } from './HydraulicPaletteSidebar';
import { HydraulicInspectorPanel } from './HydraulicInspectorPanel';
import { PlanarIdeLayout } from '../layout/PlanarIdeLayout';
import {
  ActiveEdgeHighlight,
  PlanarEdgeHoverProvider
} from '../layout/PlanarEdgeHoverContext';
import { PlanarSidebarControlProps } from '../electrical/ElectricalPlanarView';
import { DropletIcon } from '../layout/IdeIcons';
import { useHydraulicPlanarState } from './planar/useHydraulicPlanarState';
import {
  HydraulicCanvasToolbar,
  HydraulicEmptyCanvasOverlay
} from './planar/HydraulicCanvasToolbar';
import { BottomToolbar } from '../layout/BottomToolbar';
import { useIsLightTheme } from '../../hooks/useAppTheme';

const nodeTypes = {
  hydraulicSchematic: HydraulicSchematicNode
};

const edgeTypes = {
  hydraulicPipe: HydraulicPipeEdge
};

const HydraulicPlanarWorkspace: React.FC<PlanarSidebarControlProps> = ({
  leftSidebarVisible,
  rightSidebarVisible,
  onToggleLeftSidebar,
  onToggleRightSidebar,
}) => {
  const isLight = useIsLightTheme();
  const {
    wrapperRef,
    fitView,
    rightTab,
    setRightTab,
    nodes,
    edges,
    edgeStyle,
    customTemplates,
    setCustomTemplates,
    setSelectedNodeId,
    setSelectedEdgeId,
    confirmClear,
    canUndo,
    canRedo,
    hasClipboard,
    hasSelection,
    undo,
    redo,
    copySelection,
    cutSelection,
    pasteClipboard,
    selectAll,
    handleNodeDragStart,
    onNodesChange,
    onEdgesChange,
    onConnect,
    handleAddTemplateClick,
    handleDragOver,
    handleDrop,
    handleUpdateNodeData,
    handleDeleteNode,
    handleUpdateEdgeData,
    handleDeleteEdge,
    handleEdgeStyleChange,
    handleClearCanvas,
    placedCatalogIds,
    selectedNode,
    selectedEdge,
    bomSummary,
    toolMode,
    setToolMode,
    isSpaceDown,
    setIsSpaceDown,
    isGridSnapEnabled,
    setIsGridSnapEnabled,
    selectedNodeIds,
    alignNodes,
    selectedNodeId
  } = useHydraulicPlanarState();

  const handleCenterView = useCallback(() => {
    const selectedNodes = nodes.filter((n) => n.selected || n.id === selectedNodeId);
    if (selectedNodes.length > 0) {
      fitView({ nodes: selectedNodes.map((n) => ({ id: n.id })), padding: 0.3, duration: 300 });
    } else {
      fitView({ padding: 0.22, duration: 300 });
    }
  }, [nodes, selectedNodeId, fitView]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space' && !e.repeat) {
        setIsSpaceDown(true);
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        if (e.key.toLowerCase() === 'h') {
          setToolMode('pan');
        } else if (e.key.toLowerCase() === 'v') {
          setToolMode('select');
        }
      }

      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (!e.shiftKey && e.code === 'KeyS') {
          e.preventDefault();
          setIsGridSnapEnabled((prev) => !prev);
        } else if (!e.shiftKey && e.code === 'KeyV') {
          e.preventDefault();
          handleCenterView();
        } else if (e.shiftKey && selectedNodeIds.length > 1) {
          if (e.code === 'KeyM') {
            e.preventDefault();
            alignNodes('vertical-center', selectedNodeIds);
          } else if (e.code === 'KeyC') {
            e.preventDefault();
            alignNodes('horizontal-center', selectedNodeIds);
          } else if (e.code === 'KeyH') {
            e.preventDefault();
            alignNodes('distribute-horizontal', selectedNodeIds);
          } else if (e.code === 'KeyV') {
            e.preventDefault();
            alignNodes('distribute-vertical', selectedNodeIds);
          }
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpaceDown(false);
      }
    };

    const handleEditorAction = (e: Event) => {
      const custom = e as CustomEvent<{ action: string }>;
      const act = custom.detail?.action;
      if (act === 'centerView') handleCenterView();
      else if (act === 'toggleGrid') setIsGridSnapEnabled((prev) => !prev);
      else if (act === 'align-vertical') alignNodes('vertical-center', selectedNodeIds);
      else if (act === 'align-horizontal') alignNodes('horizontal-center', selectedNodeIds);
      else if (act === 'distribute-horizontal') alignNodes('distribute-horizontal', selectedNodeIds);
      else if (act === 'distribute-vertical') alignNodes('distribute-vertical', selectedNodeIds);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('editor-action', handleEditorAction);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('editor-action', handleEditorAction);
    };
  }, [selectedNodeIds, alignNodes, handleCenterView, setIsGridSnapEnabled, setIsSpaceDown, setToolMode]);

  const selectedEdgeHighlight = useMemo<ActiveEdgeHighlight | null>(() => {
    if (!selectedEdge) return null;
    const fluidType = selectedEdge.data?.fluidType || 'cold';
    const meta = FLUID_META[fluidType] || FLUID_META.cold;
    const accentColor = selectedEdge.data?.isOverloaded
      ? '#ef4444'
      : selectedEdge.data?.color || meta.color;
    return {
      edgeId: selectedEdge.id,
      sourceNodeId: selectedEdge.source,
      sourceHandleId: selectedEdge.sourceHandle,
      targetNodeId: selectedEdge.target,
      targetHandleId: selectedEdge.targetHandle,
      accentColor
    };
  }, [selectedEdge]);

  return (
    <PlanarEdgeHoverProvider selectedEdgeHighlight={selectedEdgeHighlight}>
      <PlanarIdeLayout
        leftSidebarVisible={leftSidebarVisible}
        rightSidebarVisible={rightSidebarVisible}
        onToggleLeftSidebar={onToggleLeftSidebar}
        onToggleRightSidebar={onToggleRightSidebar}
        leftTitle="CATÁLOGO HIDRÁULICO 2D"
        leftActivityTitle="Catálogo de Componentes Hidráulicos"
        leftActivityIcon={<DropletIcon />}
        leftContent={
          <HydraulicPaletteSidebar
            onAddTemplate={handleAddTemplateClick}
            placedCatalogIds={placedCatalogIds}
            customTemplates={customTemplates}
            onCreateCustomTemplate={(tpl) => setCustomTemplates((prev) => [...prev, tpl])}
            onRemoveCustomTemplate={(cid) =>
              setCustomTemplates((prev) => prev.filter((t) => t.catalogId !== cid))
            }
          />
        }
        rightTab={rightTab}
        onRightTabChange={setRightTab}
        rightInspectorTitle="INSPETOR HIDRÁULICO 2D"
        rightBomTitle="LISTA DE COMPRAS & TUBOS"
        rightContent={
          <HydraulicInspectorPanel
            nodes={nodes}
            edges={edges}
            selectedNode={selectedNode}
            selectedEdge={selectedEdge}
            onUpdateNodeData={handleUpdateNodeData}
            onDeleteNode={handleDeleteNode}
            onUpdateEdgeData={handleUpdateEdgeData}
            onDeleteEdge={handleDeleteEdge}
            onSelectEdge={(edgeId) => {
              setSelectedEdgeId(edgeId);
              setSelectedNodeId(null);
              setRightTab('inspector');
            }}
            activeTab={rightTab}
            onTabChange={setRightTab}
          />
        }
        canvasContent={
          <div
            ref={wrapperRef}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            style={{
              flex: 1,
              height: '100%',
              minWidth: 0,
              minHeight: 0,
              position: 'relative',
              overflow: 'hidden',
              background: isLight ? '#f1f5f9' : '#090e1a',
            }}
          >
            <HydraulicCanvasToolbar
              nodeCount={nodes.length}
              edgeCount={edges.length}
              bomSummary={bomSummary}
              edgeStyle={edgeStyle}
              confirmClear={confirmClear}
              canUndo={canUndo}
              canRedo={canRedo}
              hasSelection={hasSelection}
              hasClipboard={hasClipboard}
              onUndo={undo}
              onRedo={redo}
              onCopy={copySelection}
              onCut={cutSelection}
              onPaste={pasteClipboard}
              onSelectAll={selectAll}
              onEdgeStyleChange={handleEdgeStyleChange}
              onFitView={() => fitView({ padding: 0.22, duration: 300 })}
              onClearCanvas={handleClearCanvas}
            />

            {nodes.length === 0 && <HydraulicEmptyCanvasOverlay />}

            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onNodeDragStart={handleNodeDragStart}
              onConnect={onConnect}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              connectionMode={ConnectionMode.Loose}
              colorMode={isLight ? 'light' : 'dark'}
              proOptions={{ hideAttribution: true }}
              snapToGrid={isGridSnapEnabled}
              snapGrid={[12, 12]}
              deleteKeyCode={['Delete', 'Backspace']}
              panOnDrag={toolMode === 'pan' || isSpaceDown ? [0, 1, 2] : [1, 2]}
              selectionOnDrag={toolMode === 'select' && !isSpaceDown}
              panOnScroll={toolMode === 'select' && !isSpaceDown}
              selectionMode={SelectionMode.Partial}
              className={toolMode === 'pan' || isSpaceDown ? 'canvas-pan-mode' : 'canvas-select-mode'}
              onNodeClick={(_, node) => {
                setSelectedNodeId(node.id);
                setSelectedEdgeId(null);
              }}
              onEdgeClick={(_, edge) => {
                setSelectedEdgeId(edge.id);
                setSelectedNodeId(null);
              }}
              onPaneClick={() => {
                setSelectedNodeId(null);
                setSelectedEdgeId(null);
              }}
              fitView
            >
              <Background variant={BackgroundVariant.Dots} gap={18} size={1.2} color={isLight ? '#cbd5e1' : '#1e293b'} />
              <Controls />
              <MiniMap
                pannable
                zoomable
                nodeColor={(n) => {
                  const cat = (n.data as HydraulicNodeData)?.category;
                  if (cat === 'system_fixed') return '#38bdf8';
                  if (cat === 'water_points') return '#34d399';
                  if (cat === 'valves_fittings') return '#fb923c';
                  return '#c084fc';
                }}
                maskColor={isLight ? 'rgba(241, 245, 249, 0.7)' : undefined}
                style={{
                  background: isLight ? '#ffffff' : '#0f172a',
                  border: isLight ? '1px solid rgba(14, 165, 233, 0.35)' : '1px solid rgba(56, 189, 248, 0.3)'
                }}
              />
            </ReactFlow>

            <BottomToolbar
              toolMode={toolMode}
              setToolMode={setToolMode}
              isSpaceDown={isSpaceDown}
              isGridSnapEnabled={isGridSnapEnabled}
              setIsGridSnapEnabled={setIsGridSnapEnabled}
              selectedNodeIds={selectedNodeIds}
              onCenterView={handleCenterView}
              onAlignNodes={alignNodes}
            />
          </div>
        }
      />
    </PlanarEdgeHoverProvider>
  );
};

export const HydraulicPlanarView: React.FC<PlanarSidebarControlProps> = (props) => {
  const { viewMode } = useSolar();
  if (viewMode !== 'hydraulic_planar') return null;

  return (
    <ReactFlowProvider>
      <HydraulicPlanarWorkspace {...props} />
    </ReactFlowProvider>
  );
};
