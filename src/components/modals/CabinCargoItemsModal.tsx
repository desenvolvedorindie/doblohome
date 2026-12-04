import React, { useState, useMemo } from 'react';
import { useSolar } from '../../context/SolarContext';
import { CabinCargoItem, CabinCargoZone } from '../../types';
import { CABIN_CARGO_ZONE_META, resolveCabinCargoCoordsM } from '../../utils/installedItemsWeightCalculator';
import { getInternalLayoutPlanMm } from '../../utils/furnitureWeightCalculator';
import { isPopMotorcycleItem, isMotoRampItem, hasCabinCargo3DVisual } from '../../three/CabinCargoVisualizer';

interface CabinQuickSuggestion {
  name: string;
  weightKg: number;
  category: string;
  zone: CabinCargoZone;
  posXMm: number;
  posZMm: number;
  posYMm: number;
  icon: string;
  notes?: string;
}

const CABIN_QUICK_SUGGESTIONS: CabinQuickSuggestion[] = [
  {
    name: 'Moto Honda Pop 100 / 110i',
    weightKg: 87.0,
    category: 'Moto / Bike',
    zone: 'center_aisle',
    posXMm: 0,
    posZMm: -600,
    posYMm: 930,
    icon: '🛵',
    notes: 'Abastecida, no corredor entre armários (CG a 450 mm do piso)',
  },
  {
    name: 'Moto Honda Biz 110i / 125',
    weightKg: 98.0,
    category: 'Moto / Bike',
    zone: 'center_aisle',
    posXMm: 0,
    posZMm: -600,
    posYMm: 800,
    icon: '🛵',
    notes: 'No corredor central entre armários',
  },
  {
    name: 'Rampa Dobrável de Alumínio p/ Moto',
    weightKg: 6.5,
    category: 'Ferramentas',
    zone: 'center_aisle',
    posXMm: 0,
    posZMm: -800,
    posYMm: 560,
    icon: '🧰',
  },
  {
    name: 'Kit Cintas Catraca & Trava de Roda',
    weightKg: 2.5,
    category: 'Ferramentas',
    zone: 'center_aisle',
    posXMm: 0,
    posZMm: -400,
    posYMm: 560,
    icon: '🪢',
  },
  {
    name: 'Bicicleta Aro 29 / Dobrável',
    weightKg: 14.0,
    category: 'Moto / Bike',
    zone: 'center_aisle',
    posXMm: 0,
    posZMm: -650,
    posYMm: 820,
    icon: '🚲',
  },
  {
    name: 'Mala de Viagem / Roupas',
    weightKg: 15.0,
    category: 'Bagagem',
    zone: 'rear_floor',
    posXMm: 0,
    posZMm: -1150,
    posYMm: 680,
    icon: '🧳',
  },
  {
    name: 'Cooler 32L Abastecido',
    weightKg: 12.0,
    category: 'Cozinha',
    zone: 'rear_floor',
    posXMm: 0,
    posZMm: -1050,
    posYMm: 660,
    icon: '🧊',
  },
  {
    name: 'Caixa de Ferramentas Completa',
    weightKg: 10.0,
    category: 'Ferramentas',
    zone: 'front_floor',
    posXMm: 0,
    posZMm: 50,
    posYMm: 600,
    icon: '🧰',
  },
  {
    name: 'Galão Reserva 5L (Gasolina)',
    weightKg: 4.5,
    category: 'Combustível',
    zone: 'rear_floor',
    posXMm: 250,
    posZMm: -1200,
    posYMm: 620,
    icon: '⛽',
  },
  {
    name: 'Mesa + Cadeiras Dobráveis',
    weightKg: 8.5,
    category: 'Camping',
    zone: 'center_aisle',
    posXMm: 0,
    posZMm: -750,
    posYMm: 620,
    icon: '⛺',
  },
];

const ZONE_OPTIONS: { value: CabinCargoZone; label: string }[] = [
  { value: 'center_aisle', label: CABIN_CARGO_ZONE_META.center_aisle.label },
  { value: 'rear_floor', label: CABIN_CARGO_ZONE_META.rear_floor.label },
  { value: 'front_floor', label: CABIN_CARGO_ZONE_META.front_floor.label },
  { value: 'left_side', label: CABIN_CARGO_ZONE_META.left_side.label },
  { value: 'right_side', label: CABIN_CARGO_ZONE_META.right_side.label },
];

export const CabinCargoItemsModal: React.FC = () => {
  const {
    activeModal,
    closeModal,
    cabinCargoItems,
    addCabinCargoItem,
    updateCabinCargoItem,
    removeCabinCargoItem,
    clearCabinCargoItems,
    cargoItemCategories,
    addCargoItemCategory,
    internalGrid,
    internalBoxes,
    setInternalGrid,
    setViewMode,
    sceneManager,
  } = useSolar();

  const handleViewCargoItemIn3D = (item: CabinCargoItem) => {
    if (item.enabled === false) {
      updateCabinCargoItem(item.id, { enabled: true });
    }
    const isMoto = isPopMotorcycleItem(item);
    if (isMoto && internalGrid.ceiling?.visibleIn3D !== false) {
      setInternalGrid((prev) => ({
        ...prev,
        ceiling: { ...(prev.ceiling || ({} as any)), visibleIn3D: false },
      }));
    }
    closeModal();
    setViewMode('internal_boxes');
    setTimeout(() => {
      if (isMoto) {
        sceneManager?.focusOnCabinMoto?.(item.id);
      } else {
        sceneManager?.focusOnCabinRamp?.(item.id);
      }
    }, 120);
  };

  const furniturePlan = useMemo(
    () => getInternalLayoutPlanMm(internalGrid, internalBoxes),
    [internalGrid, internalBoxes]
  );

  const [name, setName] = useState('');
  const [weightKg, setWeightKg] = useState<string>('10.0');
  const [quantity, setQuantity] = useState<number>(1);
  const [category, setCategory] = useState('Moto / Bike');
  const [zone, setZone] = useState<CabinCargoZone>('center_aisle');
  const [posXMm, setPosXMm] = useState<number>(0);
  const [posZMm, setPosZMm] = useState<number>(-600);
  const [posYMm, setPosYMm] = useState<number>(780);
  const [notes, setNotes] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  if (activeModal !== 'cabin-items') return null;

  const items: CabinCargoItem[] = cabinCargoItems || [];
  const activeItems = items.filter((it) => it.enabled !== false);
  const totalItemsWeight = activeItems.reduce(
    (sum, it) => sum + (Number(it.weightKg) || 0) * Math.max(1, it.quantity || 1),
    0
  );

  const handleZoneSelect = (nextZone: CabinCargoZone) => {
    setZone(nextZone);
    const meta = CABIN_CARGO_ZONE_META[nextZone];
    if (meta) {
      setPosXMm(Math.round(meta.coords.x * 1000));
      setPosZMm(Math.round(meta.coords.z * 1000));
      setPosYMm(Math.round(meta.coords.y * 1000));
    }
  };

  const handleAddOrUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedWeight = parseFloat(weightKg);
    if (!name.trim() || isNaN(parsedWeight) || parsedWeight <= 0) return;

    const payload = {
      name: name.trim(),
      weightKg: parsedWeight,
      quantity: quantity > 0 ? quantity : 1,
      category,
      zone,
      posXMm,
      posZMm,
      posYMm,
      notes: notes.trim() || undefined,
    };

    if (editingItemId) {
      updateCabinCargoItem(editingItemId, payload);
      setEditingItemId(null);
    } else {
      addCabinCargoItem(payload);
    }

    setName('');
    setWeightKg('10.0');
    setQuantity(1);
    setNotes('');
  };

  const handleStartEdit = (item: CabinCargoItem) => {
    const resolved = resolveCabinCargoCoordsM(item);
    setEditingItemId(item.id);
    setName(item.name);
    setWeightKg(item.weightKg.toString());
    setQuantity(item.quantity || 1);
    const validCat = cargoItemCategories.find((c) => c.name === item.category)?.name;
    setCategory(validCat || cargoItemCategories[0]?.name || 'Moto / Bike');
    setZone(item.zone || 'center_aisle');
    setPosXMm(Math.round(resolved.x * 1000));
    setPosZMm(Math.round(resolved.z * 1000));
    setPosYMm(Math.round(resolved.y * 1000));
    setNotes(item.notes || '');
  };

  const handleQuickAddCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    if (addCargoItemCategory({ name: trimmed })) {
      setCategory(trimmed);
      setNewCategoryName('');
      setShowNewCategoryInput(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingItemId(null);
    setName('');
    setWeightKg('10.0');
    setQuantity(1);
    setNotes('');
  };

  const handleAddSuggestion = (sug: CabinQuickSuggestion) => {
    addCabinCargoItem({
      name: sug.name,
      weightKg: sug.weightKg,
      quantity: 1,
      category: sug.category,
      zone: sug.zone,
      posXMm: sug.posXMm,
      posZMm: sug.posZMm,
      posYMm: sug.posYMm,
      notes: sug.notes,
    });
  };

  // Mini-planta SVG interativa (X × Z):
  // ViewBox 340 x 156 (folga superior e inferior para rótulos sem sobrepor as rodas)
  // Z vai de -1550 (traseira, x=32) até +1350 (eixo dianteiro, x=308) -> centerX (Z=0) = 179, scaleZ = 0.095 px/mm
  // X vai de -650 (esq/motorista) até +650 (dir/passageiro) -> centerY (X=0) = 78, scaleX = 0.068 px/mm
  const mapCenterX = 179;
  const mapCenterY = 78;
  const mapScaleZ = 0.095;
  const mapScaleX = 0.068;

  const toMapX = (zMm: number) => mapCenterX + zMm * mapScaleZ;
  const toMapY = (xMm: number) => mapCenterY + xMm * mapScaleX;

  const handlePlanClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * 340;
    const svgY = ((e.clientY - rect.top) / rect.height) * 156;
    const rawZ = Math.round(((svgX - mapCenterX) / mapScaleZ) / 25) * 25;
    const rawX = Math.round(((svgY - mapCenterY) / mapScaleX) / 25) * 25;
    setPosZMm(Math.max(-1450, Math.min(350, rawZ)));
    setPosXMm(Math.max(-600, Math.min(600, rawX)));
  };

  return (
    <div className="modal-overlay open" onClick={closeModal}>
      <div
        className="modal-window"
        style={{ maxWidth: '900px', width: '95%', maxHeight: '90vh', overflowY: 'auto', borderRadius: '14px' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '22px' }}>🚐</span>
            <div>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#f8fafc' }}>
                Itens & Carga no Interior da Doblò
              </h2>
              <p style={{ margin: 0, fontSize: '11px', color: '#94a3b8' }}>
                Cadastre motos (ex: Honda Pop 100 entre os armários), bicicletas e malas e posicione exatamente nos eixos X, Z e Y para cálculo real de CG e SSF.
              </p>
            </div>
          </div>
          <button className="btn-close" onClick={closeModal} title="Fechar modal">✕</button>
        </div>

        {/* Card de Resumo */}
        <div
          style={{
            padding: '12px 16px',
            background: 'rgba(15, 23, 42, 0.78)',
            border: '1.5px solid rgba(249, 115, 22, 0.4)',
            borderRadius: '10px',
            margin: '12px 0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#fb923c', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
              Carga Total no Interior (Assoalho / Corredor)
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '4px' }}>
              <span style={{ fontSize: '24px', fontWeight: 900, color: '#f8fafc', fontFamily: 'var(--font-mono)' }}>
                {totalItemsWeight.toFixed(1)} kg
              </span>
              <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                ({activeItems.length === items.length
                  ? `${items.length} ${items.length === 1 ? 'item ativo' : 'itens ativos'}`
                  : `${activeItems.length}/${items.length} ativos`})
              </span>
            </div>
          </div>
          <div style={{ fontSize: '11px', color: '#cbd5e1', maxWidth: '410px', lineHeight: 1.45 }}>
            💡 Posicionar cargas pesadas (como a <strong>Pop 100</strong>) próximas ao centro (<strong>X = 0</strong>) e mais para frente entre os eixos melhora o <strong>SSF</strong> e evita sobrecarga no eixo traseiro.
          </div>
        </div>

        {/* Sugestões Rápidas */}
        <div style={{ marginBottom: '14px' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, color: '#fbbf24', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            ⚡ Adicionar Sugestões Rápidas (1 clique):
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '6px' }}>
            {CABIN_QUICK_SUGGESTIONS.map((sug, idx) => (
              <button
                key={sug.name}
                type="button"
                className="btn-compact"
                onClick={() => handleAddSuggestion(sug)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px',
                  padding: '6px 9px',
                  background: idx === 0 ? 'rgba(249, 115, 22, 0.16)' : 'rgba(30, 41, 59, 0.65)',
                  border: `1px solid ${idx === 0 ? 'rgba(249, 115, 22, 0.5)' : 'rgba(148, 163, 184, 0.22)'}`,
                  borderRadius: '6px',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
                title={`Adicionar ${sug.name} (${sug.weightKg} kg • Z:${sug.posZMm}mm, X:${sug.posXMm}mm)`}
              >
                <span
                  style={{
                    fontSize: '11px',
                    color: '#f1f5f9',
                    fontWeight: idx === 0 ? 700 : 500,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span>{sug.icon}</span>
                  <span>{sug.name}</span>
                </span>
                <span style={{ fontSize: '10.5px', fontWeight: 800, color: idx === 0 ? '#fb923c' : '#38bdf8', fontFamily: 'var(--font-mono)', flexShrink: 0 }}>
                  {sug.weightKg}kg
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Formulário de Cadastro / Edição + Posicionamento nos Eixos */}
        <form
          onSubmit={handleAddOrUpdate}
          style={{
            background: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(249, 115, 22, 0.35)',
            borderRadius: '8px',
            padding: '12px 14px',
            marginBottom: '14px',
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 800, color: '#fb923c', marginBottom: '8px' }}>
            {editingItemId ? '✏️ Editar Item & Posição nos Eixos' : '➕ Cadastrar Novo Item no Interior da Doblò'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.4fr 1fr 0.55fr 0.8fr', gap: '8px', alignItems: 'flex-end' }}>
            <div>
              <label style={{ fontSize: '10.5px', color: '#94a3b8', display: 'block', marginBottom: '3px' }}>
                Nome do Item:
              </label>
              <input
                type="text"
                placeholder="Ex: Honda Pop 100 / Mala / Bike"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  background: 'rgba(30, 41, 59, 0.9)',
                  color: '#ffffff',
                  fontSize: '12px',
                  boxSizing: 'border-box',
                }}
                required
              />
            </div>

            <div>
              <label style={{ fontSize: '10.5px', color: '#94a3b8', display: 'block', marginBottom: '3px' }}>
                Atalho de Zona:
              </label>
              <select
                value={zone}
                onChange={(e) => handleZoneSelect(e.target.value as CabinCargoZone)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  borderRadius: '6px',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  background: 'rgba(30, 41, 59, 0.9)',
                  color: '#ffffff',
                  fontSize: '11.5px',
                  boxSizing: 'border-box',
                }}
              >
                {ZONE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: '10.5px', color: '#94a3b8', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
                <span>Categoria:</span>
                <button
                  type="button"
                  onClick={() => setShowNewCategoryInput((v) => !v)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#fb923c',
                    fontSize: '10px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                  title="Cadastrar nova categoria de item"
                >
                  {showNewCategoryInput ? '✕ Fechar' : '+ Nova'}
                </button>
              </label>
              {showNewCategoryInput ? (
                <div style={{ display: 'flex', gap: '4px' }}>
                  <input
                    type="text"
                    placeholder="Nova categoria..."
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleQuickAddCategory();
                      }
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      padding: '6px 6px',
                      borderRadius: '6px',
                      border: '1px solid rgba(249, 115, 22, 0.5)',
                      background: 'rgba(30, 41, 59, 0.95)',
                      color: '#ffffff',
                      fontSize: '11.5px',
                      boxSizing: 'border-box',
                    }}
                    autoFocus
                  />
                  <button
                    type="button"
                    className="btn-compact primary"
                    onClick={handleQuickAddCategory}
                    style={{ padding: '4px 8px', fontSize: '11px', fontWeight: 700 }}
                    title="Salvar nova categoria"
                  >
                    ✓
                  </button>
                </div>
              ) : (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    borderRadius: '6px',
                    border: '1px solid rgba(148, 163, 184, 0.3)',
                    background: 'rgba(30, 41, 59, 0.9)',
                    color: '#ffffff',
                    fontSize: '11.5px',
                    boxSizing: 'border-box',
                  }}
                >
                  {cargoItemCategories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label style={{ fontSize: '10.5px', color: '#94a3b8', display: 'block', marginBottom: '3px' }}>
                Qtd:
              </label>
              <input
                type="number"
                min="1"
                max="99"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  borderRadius: '6px',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  background: 'rgba(30, 41, 59, 0.9)',
                  color: '#ffffff',
                  fontSize: '12px',
                  boxSizing: 'border-box',
                }}
                required
              />
            </div>

            <div>
              <label style={{ fontSize: '10.5px', color: '#94a3b8', display: 'block', marginBottom: '3px' }}>
                Peso (kg):
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="500"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                style={{
                  width: '100%',
                  padding: '6px 8px',
                  borderRadius: '6px',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  background: 'rgba(30, 41, 59, 0.9)',
                  color: '#ffffff',
                  fontSize: '12px',
                  boxSizing: 'border-box',
                }}
                required
              />
            </div>
          </div>

          {/* Posicionamento Fino nos Eixos (Mini-Mapa Planta X×Z + Sliders X, Z, Y) */}
          <div
            style={{
              marginTop: '10px',
              padding: '10px 12px',
              background: 'rgba(2, 6, 23, 0.65)',
              border: '1px solid #1e293b',
              borderRadius: '8px',
              display: 'grid',
              gridTemplateColumns: 'minmax(260px, 1.15fr) 1fr',
              gap: '12px',
              alignItems: 'center',
            }}
          >
            {/* Mini-Planta Interativa da Doblò */}
            <div>
              <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#38bdf8', marginBottom: '4px', display: 'flex', justifyContent: 'space-between' }}>
                <span>🧭 Clique na planta para posicionar nos eixos (X × Z):</span>
                <span style={{ color: '#94a3b8', fontWeight: 500 }}>Esq (-X) / Dir (+X)</span>
              </div>
              <svg
                viewBox="0 0 340 156"
                onClick={handlePlanClick}
                style={{
                  width: '100%',
                  height: 'auto',
                  display: 'block',
                  background: '#090f1d',
                  borderRadius: '6px',
                  border: '1px solid #1e293b',
                  cursor: 'crosshair',
                }}
              >
                {/* Rótulos superiores fora das rodas */}
                <text x="26" y="11" fill="#94a3b8" fontSize="7.5" fontWeight="600">← Traseira (-Z)</text>
                <text x="170" y="11" textAnchor="middle" fill="#64748b" fontSize="7">Esq (-X) ↑ / Dir (+X) ↓</text>
                <text x="314" y="11" textAnchor="end" fill="#94a3b8" fontSize="7.5" fontWeight="600">Frente (+Z) →</text>

                {/* Contorno da Doblò */}
                <rect x="26" y="26" width="288" height="104" rx="14" fill="#1e293b" fillOpacity="0.45" stroke="#475569" strokeWidth="1.4" />

                {/* Área do Assoalho / Grade de Móveis */}
                <rect
                  x={toMapX(furniturePlan.gridZMinMm)}
                  y={toMapY(furniturePlan.gridXMinMm)}
                  width={(furniturePlan.gridZMaxMm - furniturePlan.gridZMinMm) * mapScaleZ}
                  height={(furniturePlan.gridXMaxMm - furniturePlan.gridXMinMm) * mapScaleX}
                  rx="3"
                  fill="rgba(249, 115, 22, 0.05)"
                  stroke="rgba(148, 163, 184, 0.3)"
                  strokeDasharray="3 2"
                  strokeWidth="0.9"
                />

                {/* Divisórias sutis da grade de módulos */}
                {Array.from({ length: Math.max(0, furniturePlan.colsX - 1) }).map((_, i) => {
                  const xMm =
                    furniturePlan.gridXMinMm +
                    ((furniturePlan.gridXMaxMm - furniturePlan.gridXMinMm) * (i + 1)) / furniturePlan.colsX;
                  return (
                    <line
                      key={`gcol_${i}`}
                      x1={toMapX(furniturePlan.gridZMinMm)}
                      y1={toMapY(xMm)}
                      x2={toMapX(furniturePlan.gridZMaxMm)}
                      y2={toMapY(xMm)}
                      stroke="rgba(148, 163, 184, 0.14)"
                      strokeWidth="0.7"
                      strokeDasharray="2 2"
                    />
                  );
                })}
                {Array.from({ length: Math.max(0, furniturePlan.rowsZ - 1) }).map((_, i) => {
                  const zMm =
                    furniturePlan.gridZMinMm +
                    ((furniturePlan.gridZMaxMm - furniturePlan.gridZMinMm) * (i + 1)) / furniturePlan.rowsZ;
                  return (
                    <line
                      key={`grow_${i}`}
                      x1={toMapX(zMm)}
                      y1={toMapY(furniturePlan.gridXMinMm)}
                      x2={toMapX(zMm)}
                      y2={toMapY(furniturePlan.gridXMaxMm)}
                      stroke="rgba(148, 163, 184, 0.14)"
                      strokeWidth="0.7"
                      strokeDasharray="2 2"
                    />
                  );
                })}

                {/* Móveis / Armários Internos com divisórias reais */}
                {furniturePlan.boxes.map((b) => {
                  const rx = toMapX(b.zMinMm);
                  const ry = toMapY(b.xMinMm);
                  const rw = Math.max(4, (b.zMaxMm - b.zMinMm) * mapScaleZ);
                  const rh = Math.max(4, (b.xMaxMm - b.xMinMm) * mapScaleX);
                  const shortLabel = b.name.length > 10 ? `${b.name.slice(0, 9)}…` : b.name;
                  return (
                    <g key={b.id}>
                      <rect
                        x={rx}
                        y={ry}
                        width={rw}
                        height={rh}
                        rx="2"
                        fill={`${b.color}33`}
                        stroke={b.color}
                        strokeWidth="1.2"
                      />
                      {rw >= 24 && rh >= 14 && (
                        <text
                          x={rx + rw / 2}
                          y={ry + rh / 2 + 2.5}
                          textAnchor="middle"
                          fill="#e2e8f0"
                          fontSize="6.5"
                          fontWeight="600"
                          style={{ pointerEvents: 'none' }}
                        >
                          {shortLabel}
                        </text>
                      )}
                      <title>{`Módulo: ${b.name}`}</title>
                    </g>
                  );
                })}

                {/* Linhas dos eixos (Traseiro -1283, Centro 0, Dianteiro +1283) */}
                <line x1={toMapX(-1283)} y1="18" x2={toMapX(-1283)} y2="140" stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />
                <text x={toMapX(-1283)} y="151" textAnchor="middle" fill="#94a3b8" fontSize="7.5">Eixo Tras</text>

                <line x1={toMapX(0)} y1="18" x2={toMapX(0)} y2="140" stroke="#334155" strokeWidth="1" strokeDasharray="2 2" />
                <text x={toMapX(0)} y="151" textAnchor="middle" fill="#64748b" fontSize="7.5">Z=0</text>

                <line x1={toMapX(1283)} y1="18" x2={toMapX(1283)} y2="140" stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />
                <text x={toMapX(1283)} y="151" textAnchor="middle" fill="#94a3b8" fontSize="7.5">Eixo Diant</text>

                {/* Linha Central X=0 */}
                <line x1="20" y1={mapCenterY} x2="320" y2={mapCenterY} stroke="#0284c7" strokeWidth="1" strokeDasharray="4 2" />

                {/* Rodas */}
                <rect x={toMapX(-1283) - 12} y="20" width="24" height="8" rx="2" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
                <rect x={toMapX(-1283) - 12} y="128" width="24" height="8" rx="2" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
                <rect x={toMapX(1283) - 12} y="20" width="24" height="8" rx="2" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
                <rect x={toMapX(1283) - 12} y="128" width="24" height="8" rx="2" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />

                {/* Itens já cadastrados (ativos) */}
                {items
                  .filter((it) => it.id !== editingItemId && it.enabled !== false)
                  .map((it) => {
                    const c = resolveCabinCargoCoordsM(it);
                    return (
                      <g key={it.id} transform={`translate(${toMapX(c.z * 1000)}, ${toMapY(c.x * 1000)})`}>
                        <circle r="4.5" fill="rgba(56, 189, 248, 0.35)" stroke="#38bdf8" strokeWidth="1" />
                        <title>{`${it.name} (${it.weightKg} kg)`}</title>
                      </g>
                    );
                  })}

                {/* Ponto do item atual sendo posicionado */}
                <g transform={`translate(${toMapX(posZMm)}, ${toMapY(posXMm)})`}>
                  <circle r="10" fill="rgba(249, 115, 22, 0.25)" stroke="#fb923c" strokeWidth="1.2" />
                  <circle r="4.5" fill="#f97316" stroke="#fff" strokeWidth="1.2" />
                </g>
              </svg>
            </div>

            {/* Sliders dos 3 Eixos (Z, X, Y) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: '#cbd5e1' }}>
                  <span>Eixo Z (Traseira ↔ Dianteira):</span>
                  <strong style={{ color: '#fb923c', fontFamily: 'var(--font-mono)' }}>
                    {posZMm >= 0 ? `+${posZMm}` : posZMm} mm
                  </strong>
                </div>
                <input
                  type="range"
                  min={-1400}
                  max={350}
                  step={25}
                  value={posZMm}
                  onChange={(e) => setPosZMm(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#f97316' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#64748b' }}>
                  <span>Porta-malas (-1400)</span>
                  <span>Centro (0)</span>
                  <span>Bancos (+350)</span>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: '#cbd5e1' }}>
                  <span>Eixo X (Esq/Mot ↔ Dir/Pass):</span>
                  <strong style={{ color: '#a78bfa', fontFamily: 'var(--font-mono)' }}>
                    {posXMm === 0 ? '0 mm (Centro)' : `${posXMm > 0 ? `+${posXMm}` : posXMm} mm`}
                  </strong>
                </div>
                <input
                  type="range"
                  min={-600}
                  max={600}
                  step={25}
                  value={posXMm}
                  onChange={(e) => setPosXMm(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#a78bfa' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#64748b' }}>
                  <span>Motorista (-600)</span>
                  <span>Corredor (0)</span>
                  <span>Passageiro (+600)</span>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: '#cbd5e1' }}>
                  <span>Eixo Y (Altura do CG do solo):</span>
                  <strong style={{ color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>
                    {posYMm} mm
                  </strong>
                </div>
                <input
                  type="range"
                  min={520}
                  max={1450}
                  step={20}
                  value={posYMm}
                  onChange={(e) => setPosYMm(Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#38bdf8' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#64748b' }}>
                  <span>Piso baixo (520)</span>
                  <span>Pop 100 (~780)</span>
                  <span>Alto (1450)</span>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '8px' }}>
            <input
              type="text"
              placeholder="Observação opcional (ex: abastecida, amarrada com catracas...)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              style={{
                flex: 1,
                padding: '6px 10px',
                borderRadius: '6px',
                border: '1px solid rgba(148, 163, 184, 0.25)',
                background: 'rgba(30, 41, 59, 0.75)',
                color: '#e2e8f0',
                fontSize: '11.5px',
              }}
            />
            {editingItemId && (
              <button
                type="button"
                className="btn-compact"
                onClick={handleCancelEdit}
                style={{ padding: '6px 12px', fontSize: '11.5px' }}
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              className="btn-compact primary"
              style={{ padding: '6px 14px', fontSize: '12px', fontWeight: 700 }}
            >
              {editingItemId ? '💾 Salvar' : '➕ Adicionar'}
            </button>
          </div>
        </form>

        {/* Lista de Itens Cadastrados */}
        <div style={{ background: 'rgba(15, 23, 42, 0.6)', border: '1px solid #1e293b', borderRadius: '8px', overflow: 'hidden', flexShrink: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderBottom: '1px solid #1e293b' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#cbd5e1' }}>
              📋 Itens Cadastrados no Interior ({items.length})
            </span>
            {items.length > 0 && (
              <button
                type="button"
                className="btn-compact"
                onClick={clearCabinCargoItems}
                style={{
                  fontSize: '11px',
                  padding: '3px 9px',
                  color: '#f87171',
                  borderColor: 'rgba(239, 68, 68, 0.35)',
                  background: 'rgba(239, 68, 68, 0.1)',
                }}
              >
                🗑️ Limpar Tudo
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '12px' }}>
              Nenhum item cadastrado no interior da Doblò ainda. Clique em <strong>Moto Honda Pop 100 / 110i</strong> acima ou cadastre um item personalizado.
            </div>
          ) : (
            <div style={{ overflowX: 'auto', maxHeight: '340px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #1e293b', color: '#94a3b8', fontSize: '10.5px', textTransform: 'uppercase' }}>
                  <th style={{ padding: '8px 10px', textAlign: 'center', width: '54px' }}>Ativo</th>
                  <th style={{ padding: '8px 12px', textAlign: 'left' }}>Item</th>
                  <th style={{ padding: '8px 12px', textAlign: 'left' }}>Coordenadas nos Eixos (mm)</th>
                  <th style={{ padding: '8px 12px', textAlign: 'center' }}>Qtd</th>
                  <th style={{ padding: '8px 12px', textAlign: 'right' }}>Unit.</th>
                  <th style={{ padding: '8px 12px', textAlign: 'right' }}>Total</th>
                  <th style={{ padding: '8px 12px', textAlign: 'right' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const isEnabled = item.enabled !== false;
                  const qty = Math.max(1, item.quantity || 1);
                  const totalKg = +(item.weightKg * qty).toFixed(1);
                  const c = resolveCabinCargoCoordsM(item);
                  const xMm = Math.round(c.x * 1000);
                  const yMm = Math.round(c.y * 1000);
                  const zMm = Math.round(c.z * 1000);
                  return (
                    <tr
                      key={item.id}
                      style={{
                        borderBottom: '1px solid rgba(255,255,255,0.05)',
                        opacity: isEnabled ? 1 : 0.48,
                        transition: 'opacity 0.15s ease',
                      }}
                    >
                      <td style={{ padding: '9px 10px', textAlign: 'center' }}>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isEnabled}
                          onClick={() => updateCabinCargoItem(item.id, { enabled: !isEnabled })}
                          title={isEnabled ? 'Desativar item do cálculo de peso e CG' : 'Ativar item no cálculo de peso e CG'}
                          style={{
                            width: '34px',
                            height: '18px',
                            borderRadius: '999px',
                            border: `1px solid ${isEnabled ? '#f97316' : '#475569'}`,
                            background: isEnabled ? '#f97316' : '#1e293b',
                            position: 'relative',
                            cursor: 'pointer',
                            padding: 0,
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <span
                            style={{
                              position: 'absolute',
                              top: '2px',
                              left: isEnabled ? '17px' : '2px',
                              width: '12px',
                              height: '12px',
                              borderRadius: '50%',
                              background: '#ffffff',
                              transition: 'left 0.15s ease',
                            }}
                          />
                        </button>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, color: '#f1f5f9', textDecoration: isEnabled ? 'none' : 'line-through' }}>
                            {item.name}
                          </span>
                          {hasCabinCargo3DVisual(item) && (
                            <span
                              style={{
                                fontSize: '9.5px',
                                fontWeight: 800,
                                padding: '1px 6px',
                                borderRadius: '999px',
                                background: isEnabled ? 'rgba(16, 185, 129, 0.2)' : 'rgba(100, 116, 139, 0.2)',
                                border: `1px solid ${isEnabled ? 'rgba(52, 211, 153, 0.45)' : 'rgba(148, 163, 184, 0.3)'}`,
                                color: isEnabled ? '#34d399' : '#94a3b8',
                              }}
                              title="Desenhado em 3D em escala real nos modos 1. Módulos e 2. Doblò"
                            >
                              {isPopMotorcycleItem(item)
                                ? (isEnabled ? '🛵 3D Ativo' : '🛵 3D Oculto')
                                : (isEnabled ? '🪜 3D Ativo' : '🪜 3D Oculto')}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '10.5px', color: '#64748b' }}>
                          {item.category || 'Sem categoria'}
                          {item.notes ? ` • ${item.notes}` : ''}
                          {!isEnabled && ' • (Desativado no cálculo)'}
                        </div>
                      </td>
                      <td style={{ padding: '9px 12px', color: '#cbd5e1', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
                        Z:{zMm >= 0 ? `+${zMm}` : zMm} • X:{xMm >= 0 ? `+${xMm}` : xMm} • Y:{yMm}
                      </td>
                      <td style={{ padding: '9px 12px', textAlign: 'center', color: '#94a3b8' }}>{qty}</td>
                      <td style={{ padding: '9px 12px', textAlign: 'right', color: '#94a3b8', fontFamily: 'var(--font-mono)' }}>
                        {item.weightKg.toFixed(1)} kg
                      </td>
                      <td style={{ padding: '9px 12px', textAlign: 'right', fontWeight: 800, color: isEnabled ? '#fb923c' : '#64748b', fontFamily: 'var(--font-mono)' }}>
                        {isEnabled ? `${totalKg.toFixed(1)} kg` : '0.0 kg'}
                      </td>
                      <td style={{ padding: '9px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {hasCabinCargo3DVisual(item) && (
                          <button
                            type="button"
                            className="btn-compact"
                            onClick={() => handleViewCargoItemIn3D(item)}
                            style={{
                              fontSize: '10.5px',
                              padding: '3px 7px',
                              marginRight: '4px',
                              color: '#34d399',
                              borderColor: 'rgba(16, 185, 129, 0.45)',
                              background: 'rgba(16, 185, 129, 0.14)',
                              fontWeight: 700,
                            }}
                            title="Ir direto para o 3D e focar a câmera neste item"
                          >
                            👁️ 3D
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-compact"
                          onClick={() => handleStartEdit(item)}
                          style={{ fontSize: '11px', padding: '3px 7px', marginRight: '4px' }}
                          title="Editar item e posição nos eixos"
                        >
                          ✏️
                        </button>
                        <button
                          type="button"
                          className="btn-compact"
                          onClick={() => removeCabinCargoItem(item.id)}
                          style={{ fontSize: '11px', padding: '3px 7px', color: '#f87171', borderColor: 'rgba(239,68,68,0.35)' }}
                          title="Remover item"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {(() => {
              const motoItem = items.find((it) => isPopMotorcycleItem(it));
              const rampItem = items.find((it) => isMotoRampItem(it));
              return (
                <>
                  {motoItem && (
                    <button
                      type="button"
                      className="btn-compact"
                      onClick={() => handleViewCargoItemIn3D(motoItem)}
                      style={{
                        padding: '7px 14px',
                        fontSize: '12px',
                        fontWeight: 800,
                        background: 'rgba(16, 185, 129, 0.18)',
                        borderColor: 'rgba(52, 211, 153, 0.5)',
                        color: '#34d399',
                      }}
                    >
                      🛵 Ver {motoItem.name} no 3D
                    </button>
                  )}
                  {rampItem && (
                    <button
                      type="button"
                      className="btn-compact"
                      onClick={() => handleViewCargoItemIn3D(rampItem)}
                      style={{
                        padding: '7px 14px',
                        fontSize: '12px',
                        fontWeight: 800,
                        background: 'rgba(56, 189, 248, 0.16)',
                        borderColor: 'rgba(56, 189, 248, 0.45)',
                        color: '#38bdf8',
                      }}
                    >
                      🪜 Ver Rampa no 3D
                    </button>
                  )}
                </>
              );
            })()}
          </div>
          <button
            type="button"
            className="btn-compact primary"
            onClick={closeModal}
            style={{ padding: '7px 18px', fontSize: '12.5px', fontWeight: 700 }}
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
};
