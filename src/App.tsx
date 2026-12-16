import React, { useEffect, useState, useCallback } from 'react';
import { useSolar } from './context/SolarContext';
import { useProject } from './context/ProjectContext';
import { useAppTheme } from './hooks/useAppTheme';
import { CanvasViewport } from './components/CanvasViewport';
import { Header } from './components/Header';
import { WorkspaceSwitcher } from './components/layout/WorkspaceSwitcher';
import { StatusBar } from './components/layout/StatusBar';
import { WelcomeScreen } from './components/layout/WelcomeScreen/WelcomeScreen';
import { Sidebar } from './components/Sidebar';
import { RightPanel } from './components/RightPanel';
import { BarTooltip } from './components/BarTooltip';
import { Toast } from './components/Toast';
import { ConsumptionView } from './components/consumption/ConsumptionView';
import { BatteryModal } from './components/modals/BatteryModal';
import { MpptModal } from './components/modals/MpptModal';
import { B2bModal } from './components/modals/B2bModal';
import { UsinaModal } from './components/modals/UsinaModal';
import { PanelPresetsModal } from './components/modals/PanelPresetsModal';
import { CargoBoxPresetsModal } from './components/modals/CargoBoxPresetsModal';
import { CargoBoxItemsModal } from './components/modals/CargoBoxItemsModal';
import { CabinCargoItemsModal } from './components/modals/CabinCargoItemsModal';
import { CargoCategoriesModal } from './components/modals/CargoCategoriesModal';
import { FridgePresetsModal } from './components/modals/FridgePresetsModal';
import { PortaPottiPresetsModal } from './components/modals/PortaPottiPresetsModal';
import { StovePresetsModal } from './components/modals/StovePresetsModal';
import { BatteryPresetsModal } from './components/modals/BatteryPresetsModal';
import { MpptPresetsModal } from './components/modals/MpptPresetsModal';
import { B2bPresetsModal } from './components/modals/B2bPresetsModal';
import { WaterPumpPresetsModal } from './components/modals/WaterPumpPresetsModal';
import { InverterPresetsModal } from './components/modals/InverterPresetsModal';
import { AboutModal } from './components/modals/AboutModal';
import { TechnicalDrawingModal, TechnicalDrawingView } from './components/modals/TechnicalDrawingModal';
import { ElectricalPlanarView } from './components/electrical/ElectricalPlanarView';
import { ModuleWiringView } from './components/module-wiring/ModuleWiringView';
import { HydraulicPlanarView } from './components/hydraulic/HydraulicPlanarView';
import { WeightsView } from './components/weights/WeightsView';
import { ExecutionPlanView } from './components/execution/ExecutionPlanView';
import { ProjectConfigView } from './components/config/ProjectConfigView';
import { PurchasesView } from './components/purchases/PurchasesView';

export const App: React.FC = () => {
  const { viewMode, activeModal, closeModal } = useSolar();
  const { currentProject } = useProject();
  const { theme, setTheme } = useAppTheme();
  const [leftSidebarVisible, setLeftSidebarVisible] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('doblo_left_sidebar_visible');
      return saved === 'false' ? false : true;
    } catch {
      return true;
    }
  });
  const [rightSidebarVisible, setRightSidebarVisible] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('doblo_right_sidebar_visible');
      return saved === 'false' ? false : true;
    } catch {
      return true;
    }
  });

  const isPlanarMode =
    viewMode === 'project_config' ||
    viewMode === 'consumption' ||
    viewMode === 'electrical_planar' ||
    viewMode === 'module_wiring' ||
    viewMode === 'hydraulic_planar' ||
    viewMode === 'weights' ||
    viewMode === 'purchases' ||
    viewMode === 'technical_drawing' ||
    viewMode === 'execution_plan';

  const toggleLeftSidebar = useCallback(() => {
    setLeftSidebarVisible((v) => {
      const next = !v;
      try {
        window.localStorage.setItem('doblo_left_sidebar_visible', String(next));
      } catch {
        // ignora erro de localStorage
      }
      return next;
    });
  }, []);

  const toggleRightSidebar = useCallback(() => {
    setRightSidebarVisible((v) => {
      const next = !v;
      try {
        window.localStorage.setItem('doblo_right_sidebar_visible', String(next));
      } catch {
        // ignora erro de localStorage
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        if (e.code === 'Digit1') {
          e.preventDefault();
          toggleLeftSidebar();
        } else if (e.code === 'Digit2') {
          e.preventDefault();
          toggleRightSidebar();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleLeftSidebar, toggleRightSidebar]);

  return (
    <div className="ide-app-shell">
      <Header
        leftSidebarVisible={leftSidebarVisible}
        rightSidebarVisible={rightSidebarVisible}
        onToggleLeftSidebar={toggleLeftSidebar}
        onToggleRightSidebar={toggleRightSidebar}
        theme={theme}
        setTheme={setTheme}
      />

      {!currentProject ? (
        <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
          <WelcomeScreen />
        </div>
      ) : (
        <>
          <WorkspaceSwitcher />

          <div className="ide-workspace-body">
            {/* Workspace 3D permanece montado para preservar o SceneManager e WebGL */}
            <div
              style={{
                display: isPlanarMode ? 'none' : 'flex',
                flex: 1,
                width: '100%',
                height: '100%',
                minWidth: 0,
                minHeight: 0,
                overflow: 'hidden',
              }}
            >
              <Sidebar
                isVisible={leftSidebarVisible}
                onToggleVisible={toggleLeftSidebar}
              />
              <CanvasViewport />
              <RightPanel
                isVisible={rightSidebarVisible}
                onToggleVisible={toggleRightSidebar}
              />
            </div>

            {viewMode === 'consumption' && <ConsumptionView />}

            <ElectricalPlanarView
              leftSidebarVisible={leftSidebarVisible}
              rightSidebarVisible={rightSidebarVisible}
              onToggleLeftSidebar={toggleLeftSidebar}
              onToggleRightSidebar={toggleRightSidebar}
            />

            <ModuleWiringView />

            <HydraulicPlanarView
              leftSidebarVisible={leftSidebarVisible}
              rightSidebarVisible={rightSidebarVisible}
              onToggleLeftSidebar={toggleLeftSidebar}
              onToggleRightSidebar={toggleRightSidebar}
            />

            {viewMode === 'technical_drawing' && (
              <TechnicalDrawingView
                leftSidebarVisible={leftSidebarVisible}
                onToggleLeftSidebar={toggleLeftSidebar}
              />
            )}
            {viewMode === 'project_config' && <ProjectConfigView />}
            {viewMode === 'weights' && <WeightsView />}
            {viewMode === 'purchases' && <PurchasesView />}
            {viewMode === 'execution_plan' && <ExecutionPlanView />}
          </div>

          <BarTooltip />

          {/* Modais da IDE */}
          <BatteryModal />
          <MpptModal />
          <B2bModal />
          <UsinaModal />
          <PanelPresetsModal />
          <CargoBoxPresetsModal />
          <CargoBoxItemsModal />
          <CabinCargoItemsModal />
          <CargoCategoriesModal />
          <FridgePresetsModal />
          <PortaPottiPresetsModal />
          <StovePresetsModal />
          <BatteryPresetsModal />
          <MpptPresetsModal />
          <B2bPresetsModal />
        </>
      )}

      <WaterPumpPresetsModal />
      <InverterPresetsModal />
      <StatusBar />
      <Toast />
      <AboutModal isOpen={activeModal === 'about'} onClose={closeModal} />
      <TechnicalDrawingModal isOpen={activeModal === 'technical-drawing'} onClose={closeModal} />
    </div>
  );
};
