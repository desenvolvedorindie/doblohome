import React from 'react';
import { Download, Plus, RotateCcw, ShoppingCart } from 'lucide-react';
import { PurchasesAddForm } from './PurchasesAddForm';
import { PurchasesSummaryAndCharts } from './PurchasesSummaryAndCharts';
import { PurchasesTableSection } from './PurchasesTableSection';
import { secondaryBtnStyle } from './purchasesStyles';
import { usePurchasesState } from './usePurchasesState';

export const PurchasesView: React.FC = () => {
  const s = usePurchasesState();

  return (
    <div
      style={{
        flex: 1,
        height: '100%',
        overflowY: 'auto',
        background: 'var(--bg-primary)',
        color: 'var(--text-main)',
        padding: '20px 24px 40px',
      }}
    >
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Cabeçalho */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            paddingBottom: 14,
            borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: 'rgba(16, 185, 129, 0.14)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#10b981',
              }}
            >
              <ShoppingCart size={20} />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>Lista de Compras do Projeto</h1>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
                Itens adicionados no projeto (veículo, elétrica, hidráulica, módulos e equipamentos) sincronizados automaticamente por categoria.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {s.savedState.hiddenSourceIds.length > 0 && (
              <button
                type="button"
                onClick={s.handleRestoreHidden}
                style={secondaryBtnStyle}
                title="Restaurar itens do projeto que foram removidos desta lista"
              >
                <RotateCcw size={14} />
                <span>Restaurar ({s.savedState.hiddenSourceIds.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={s.handleExportCsv}
              style={secondaryBtnStyle}
              title="Exportar lista de compras em CSV (Excel / Google Sheets)"
            >
              <Download size={14} />
              <span>Exportar CSV</span>
            </button>

            <button
              type="button"
              onClick={() => s.setShowAddForm((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 8,
                border: '1px solid rgba(16, 185, 129, 0.5)',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#06281e',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              <Plus size={15} />
              <span>{s.showAddForm ? 'Fechar Formulário' : 'Adicionar Item'}</span>
            </button>
          </div>
        </div>

        <PurchasesSummaryAndCharts
          totals={s.totals}
          chartData={s.chartData}
          purchasedChartData={s.purchasedChartData}
          chartIncludeCar={s.chartIncludeCar}
          setChartIncludeCar={s.setChartIncludeCar}
          hoveredCatId={s.hoveredCatId}
          setHoveredCatId={s.setHoveredCatId}
          categoryFilter={s.categoryFilter}
          setCategoryFilter={s.setCategoryFilter}
        />

        {s.showAddForm && (
          <PurchasesAddForm
            newName={s.newName}
            setNewName={s.setNewName}
            newCategory={s.newCategory}
            setNewCategory={s.setNewCategory}
            newEssential={s.newEssential}
            setNewEssential={s.setNewEssential}
            newWeight={s.newWeight}
            setNewWeight={s.setNewWeight}
            newQty={s.newQty}
            setNewQty={s.setNewQty}
            newPrice={s.newPrice}
            setNewPrice={s.setNewPrice}
            newNotes={s.newNotes}
            setNewNotes={s.setNewNotes}
            handleAddItem={s.handleAddItem}
          />
        )}

        <PurchasesTableSection
          search={s.search}
          setSearch={s.setSearch}
          categoryFilter={s.categoryFilter}
          setCategoryFilter={s.setCategoryFilter}
          typeFilter={s.typeFilter}
          setTypeFilter={s.setTypeFilter}
          statusFilter={s.statusFilter}
          setStatusFilter={s.setStatusFilter}
          sortField={s.sortField}
          setSortField={s.setSortField}
          sortDir={s.sortDir}
          setSortDir={s.setSortDir}
          handleToggleSort={s.handleToggleSort}
          groupedCategories={s.groupedCategories}
          handleUpdateItem={s.handleUpdateItem}
          handleDeleteItem={s.handleDeleteItem}
        />
      </div>
    </div>
  );
};
