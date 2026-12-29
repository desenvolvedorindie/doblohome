import React, { useState } from 'react';
import { WeightCategory } from '../../utils/weightCalculator';
import { useIsLightTheme } from '../../hooks/useAppTheme';
import { CenterOfGravityAxesChart } from './CenterOfGravityAxesChart';
import { SsfRiskDetailModal } from './SsfRiskDetailModal';
import { WeightsBalanceTab } from './WeightsBalanceTab';
import { WeightsListTab } from './WeightsListTab';
import { WeightsToolbarAndKpis } from './WeightsToolbarAndKpis';
import { getWeightsTheme } from './weightsTheme';
import { useWeightsSummary } from './useWeightsSummary';

export const WeightsView: React.FC = () => {
  const isLight = useIsLightTheme();
  const wt = getWeightsTheme(isLight);

  const [activeMainTab, setActiveMainTab] = useState<'list' | 'axes' | 'kpis'>('list');
  const [showSsfModal, setShowSsfModal] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<WeightCategory | 'all'>('all');
  const [search, setSearch] = useState<string>('');

  const { solar, summary, filteredItems } = useWeightsSummary(selectedCategory, search);

  return (
    <div
      className="weights-workspace"
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        overflowY: 'auto',
        padding: '20px 24px',
        gap: '18px',
        boxSizing: 'border-box',
      }}
    >
      <WeightsToolbarAndKpis
        isLight={isLight}
        wt={wt}
        summary={summary}
        waterTank={solar.waterTank}
        underbodyWaterTank={solar.underbodyWaterTank}
        cargoBox={solar.cargoBox}
        cabinCargoItems={solar.cabinCargoItems}
        humanFigures={solar.humanFigures}
        updateHumanFigure={solar.updateHumanFigure}
        isWaterFull={solar.isWaterWeightFull}
        setIsWaterFull={solar.setIsWaterWeightFull}
        isUnderbodyWaterFull={solar.isUnderbodyWaterWeightFull}
        setIsUnderbodyWaterFull={solar.setIsUnderbodyWaterWeightFull}
        isPortaPottiFull={solar.isPortaPottiWeightFull}
        setIsPortaPottiFull={solar.setIsPortaPottiWeightFull}
        isCargoBoxFull={solar.isCargoBoxWeightFull}
        setIsCargoBoxFull={solar.setIsCargoBoxWeightFull}
        includeOccupants={solar.includeOccupantsInWeight}
        setIncludeOccupants={solar.setIncludeOccupantsInWeight}
        openModal={solar.openModal}
        setActiveMainTab={setActiveMainTab}
        setShowSsfModal={setShowSsfModal}
      />

      {/* Navegação por Abas */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: `1px solid ${wt.border}`, paddingBottom: '12px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`welcome-btn ${activeMainTab === 'list' ? 'welcome-btn-primary' : 'welcome-btn-secondary'}`}
          style={{
            height: '38px',
            padding: '0 16px',
            fontSize: '13px',
            fontWeight: 600,
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
          onClick={() => setActiveMainTab('list')}
        >
          <span>📋</span>
          <span>Listagem de Elementos &amp; Equipamentos</span>
          <span style={{ padding: '1px 7px', borderRadius: '10px', background: activeMainTab === 'list' ? 'rgba(255,255,255,0.2)' : '#334155', fontSize: '11px' }}>
            {summary.items.length}
          </span>
        </button>

        <button
          type="button"
          className={`welcome-btn ${activeMainTab === 'axes' ? 'welcome-btn-primary' : 'welcome-btn-secondary'}`}
          style={{
            height: '38px',
            padding: '0 16px',
            fontSize: '13px',
            fontWeight: 600,
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
          onClick={() => setActiveMainTab('axes')}
        >
          <span>🎯</span>
          <span>Eixos &amp; Centro de Gravidade (3D/CAD)</span>
        </button>

        <button
          type="button"
          className={`welcome-btn ${activeMainTab === 'kpis' ? 'welcome-btn-primary' : 'welcome-btn-secondary'}`}
          style={{
            height: '38px',
            padding: '0 16px',
            fontSize: '13px',
            fontWeight: 600,
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
          onClick={() => setActiveMainTab('kpis')}
        >
          <span>📊</span>
          <span>Balanço Geral &amp; Capacidades</span>
        </button>
      </div>

      {activeMainTab === 'axes' && (
        <CenterOfGravityAxesChart
          summary={summary}
          onOpenSsfDetail={() => setShowSsfModal(true)}
          cabinCargoItems={solar.cabinCargoItems}
          onUpdateCabinCargoItem={solar.updateCabinCargoItem}
          onOpenCabinItemsModal={() => solar.openModal('cabin-items')}
          internalGrid={solar.internalGrid}
          internalBoxes={solar.internalBoxes}
        />
      )}

      {activeMainTab === 'list' && (
        <WeightsListTab
          isLight={isLight}
          wt={wt}
          summary={summary}
          cargoBox={solar.cargoBox}
          cabinCargoItems={solar.cabinCargoItems}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          search={search}
          setSearch={setSearch}
          filteredItems={filteredItems}
          openModal={solar.openModal}
        />
      )}

      {activeMainTab === 'kpis' && (
        <WeightsBalanceTab isLight={isLight} summary={summary} openModal={solar.openModal} />
      )}

      <SsfRiskDetailModal isOpen={showSsfModal} onClose={() => setShowSsfModal(false)} summary={summary} />
    </div>
  );
};
