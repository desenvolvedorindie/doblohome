import React from 'react';
import { CuttingPlanPanel } from './CuttingPlanPanel';
import { WoodPiecesTab } from './WoodPiecesTab';
import { UpholsteryPiecesTab } from './UpholsteryPiecesTab';
import { MetalBarsTab } from './MetalBarsTab';
import { PvcPipesTab } from './PvcPipesTab';
import { AwningHardwareTab } from './AwningHardwareTab';
import { ShowerTentTab } from './ShowerTentTab';
import { CorkPiecesTab } from './CorkPiecesTab';
import { AirConditionerCutTab } from './AirConditionerCutTab';
import { MotoTrailerCutTab } from './MotoTrailerCutTab';
import type { CuttingTabId } from './CuttingPlanSidePanel';

interface CuttingPlanSidePanelContentProps {
  activeTab: CuttingTabId;
  setActiveTab: (tab: CuttingTabId) => void;
  allCutGroups: any[];
  selectedPieceKey: string | null;
  setSelectedPieceKey: (k: string | null) => void;
  activeGroupKey: string;
  setActiveGroupKey: (k: string) => void;
  woodOnlyStats: any;
  woodOnlyCategories: any[];
  internalBoxes: any[];
  upholsteryStats: any;
  upholsteryCategories: any[];
  barStats: any;
  weldedJointsReport: any;
  cargoBox: any;
  waterTank: any;
  setWaterTankEnabled: (v: boolean) => void;
  pvcStats: any;
  pvcBarStandard: any;
  setPvcBarStandard: (v: any) => void;
  awning: any;
  showerTent: any;
  setShowerTentEnabled: (v: boolean) => void;
  acCutStats: any;
  setAirConditionerEnabled: (v: boolean) => void;
  trailerStats: any;
  corkStats: any;
  isCorkVisible: boolean;
  toggleCorkVisibility: () => void;
  flashToast: (msg: string) => void;
  setPartsFilter: (f: any) => void;
  setViewMode: (v: any) => void;
}

export const CuttingPlanSidePanelContent: React.FC<CuttingPlanSidePanelContentProps> = ({
  activeTab,
  setActiveTab,
  allCutGroups,
  selectedPieceKey,
  setSelectedPieceKey,
  activeGroupKey,
  setActiveGroupKey,
  woodOnlyStats,
  woodOnlyCategories,
  internalBoxes,
  upholsteryStats,
  upholsteryCategories,
  barStats,
  weldedJointsReport,
  cargoBox,
  waterTank,
  setWaterTankEnabled,
  pvcStats,
  pvcBarStandard,
  setPvcBarStandard,
  awning,
  showerTent,
  setShowerTentEnabled,
  acCutStats,
  setAirConditionerEnabled,
  trailerStats,
  corkStats,
  isCorkVisible,
  toggleCorkVisibility,
  flashToast,
  setPartsFilter,
  setViewMode
}) => (
  <>
    {activeTab === 'cutting_plan' && (
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
        <CuttingPlanPanel
          woodCutGroups={allCutGroups}
          selectedPieceKey={selectedPieceKey}
          onSelectPiece={setSelectedPieceKey}
          activeGroupKey={activeGroupKey}
          onSelectGroupKey={setActiveGroupKey}
        />
      </div>
    )}

    {activeTab === 'wood_pieces' && (
      <WoodPiecesTab
        woodStats={woodOnlyStats}
        woodCategories={woodOnlyCategories}
        internalBoxes={internalBoxes}
        woodCutGroups={woodOnlyStats.cutGroups}
        selectedPieceKey={selectedPieceKey}
        setSelectedPieceKey={setSelectedPieceKey}
        setActiveGroupKey={setActiveGroupKey}
        setActiveTab={setActiveTab}
      />
    )}

    {activeTab === 'upholstery_pieces' && (
      <UpholsteryPiecesTab
        upholsteryStats={upholsteryStats}
        upholsteryCategories={upholsteryCategories}
        selectedPieceKey={selectedPieceKey}
        setSelectedPieceKey={setSelectedPieceKey}
        setActiveGroupKey={setActiveGroupKey}
        setActiveTab={setActiveTab}
      />
    )}

    {activeTab === 'metal_bars' && (
      <MetalBarsTab
        barStats={barStats}
        weldedJointsReport={weldedJointsReport}
        cargoBox={cargoBox}
      />
    )}

    {activeTab === 'pvc_pipes' && (
      <PvcPipesTab
        waterTankEnabled={waterTank.enabled}
        setWaterTankEnabled={setWaterTankEnabled}
        pvcStats={pvcStats}
        pvcBarStandard={pvcBarStandard}
        setPvcBarStandard={setPvcBarStandard}
        flashToast={flashToast}
        setPartsFilter={setPartsFilter}
        setViewMode={setViewMode}
      />
    )}

    {activeTab === 'awning_hardware' && (
      <AwningHardwareTab
        awning={awning}
        flashToast={flashToast}
        setPartsFilter={setPartsFilter}
        setViewMode={setViewMode}
      />
    )}

    {activeTab === 'shower_tent' && (
      <ShowerTentTab
        showerTent={showerTent}
        awningSide={awning.side}
        setShowerTentEnabled={setShowerTentEnabled}
        setPartsFilter={setPartsFilter}
        setViewMode={setViewMode}
      />
    )}

    {activeTab === 'air_conditioner' && (
      <AirConditionerCutTab
        acStats={acCutStats}
        setAirConditionerEnabled={setAirConditionerEnabled}
        flashToast={flashToast}
        setPartsFilter={setPartsFilter}
        setViewMode={setViewMode}
        onOpen2DOptimizer={() => {
          setActiveGroupKey('🛡️ Chapa ACM 6mm (Ar Condicionado) • 6mm');
          setActiveTab('cutting_plan');
        }}
      />
    )}

    {activeTab === 'trailer_pieces' && (
      <MotoTrailerCutTab
        trailerStats={trailerStats}
        flashToast={flashToast}
        setPartsFilter={setPartsFilter}
        setViewMode={setViewMode}
      />
    )}

    {activeTab === 'cork_pieces' && (
      <CorkPiecesTab
        corkStats={corkStats}
        isCorkVisible={isCorkVisible}
        toggleCorkVisibility={toggleCorkVisibility}
        setViewMode={setViewMode}
        setPartsFilter={setPartsFilter}
      />
    )}
  </>
);
