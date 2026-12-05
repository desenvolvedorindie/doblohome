import React, { useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import { WaterPumpPreset } from '../../types';

export const WaterPumpPresetsModal: React.FC = () => {
  const {
    activeModal,
    closeModal,
    waterPumpPresets,
    activeWaterPumpPresetId,
    selectWaterPumpPreset,
    addWaterPumpPreset,
    updateWaterPumpPreset,
    removeWaterPumpPreset,
    resetWaterPumpPresets
  } = useSolar();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [voltage, setVoltage] = useState('12.8');
  const [flowLpm, setFlowLpm] = useState('11.3');
  const [pressurePsi, setPressurePsi] = useState('55');
  const [nominalAmps, setNominalAmps] = useState('3.5');
  const [maxAmps, setMaxAmps] = useState('7.5');
  const [watts, setWatts] = useState('45');
  const [widthMm, setWidthMm] = useState('203');
  const [heightMm, setHeightMm] = useState('111');
  const [depthMm, setDepthMm] = useState('125');
  const [weightKg, setWeightKg] = useState('2.2');
  const [description, setDescription] = useState('');

  if (activeModal !== 'water-pump-presets') return null;

  const resetForm = () => {
    setName('');
    setBrand('');
    setModel('');
    setVoltage('12.8');
    setFlowLpm('11.3');
    setPressurePsi('55');
    setNominalAmps('3.5');
    setMaxAmps('7.5');
    setWatts('45');
    setWidthMm('203');
    setHeightMm('111');
    setDepthMm('125');
    setWeightKg('2.2');
    setDescription('');
    setEditingId(null);
    setShowAddForm(false);
  };

  const handleStartEdit = (preset: WaterPumpPreset) => {
    setEditingId(preset.id);
    setName(preset.name);
    setBrand(preset.brand);
    setModel(preset.model);
    setVoltage(String(preset.voltage));
    setFlowLpm(String(preset.flowLpm));
    setPressurePsi(String(preset.pressurePsi));
    setNominalAmps(String(preset.nominalAmps));
    setMaxAmps(String(preset.maxAmps));
    setWatts(String(preset.watts));
    setWidthMm(String(preset.dimensionsMm.width));
    setHeightMm(String(preset.dimensionsMm.height));
    setDepthMm(String(preset.dimensionsMm.depth));
    setWeightKg(String(preset.weightKg));
    setDescription(preset.description || '');
    setShowAddForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const payload: Omit<WaterPumpPreset, 'id' | 'isDefault'> = {
      name: name.trim(),
      brand: brand.trim() || 'Genérica',
      model: model.trim() || '12V Pressurizadora',
      voltage: parseFloat(voltage) || 12.8,
      flowLpm: parseFloat(flowLpm) || 11.3,
      pressurePsi: parseFloat(pressurePsi) || 55,
      nominalAmps: parseFloat(nominalAmps) || 3.5,
      maxAmps: parseFloat(maxAmps) || 7.5,
      watts: parseFloat(watts) || 45,
      dimensionsMm: {
        width: parseInt(widthMm, 10) || 203,
        height: parseInt(heightMm, 10) || 111,
        depth: parseInt(depthMm, 10) || 125
      },
      weightKg: parseFloat(weightKg) || 2.2,
      description: description.trim() || 'Bomba de água pressurizada 12V para motorhome'
    };

    if (editingId) {
      updateWaterPumpPreset(editingId, payload);
    } else {
      addWaterPumpPreset(payload);
    }
    resetForm();
  };

  return (
    <div className="modal-overlay open" onClick={closeModal}>
      <div
        className="modal-window glass-panel"
        style={{ maxWidth: '820px', maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <div className="modal-title">⚙️ Catálogo de Bombas d&apos;Água (Seaflo / 12V)</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Cadastre novos modelos ou alterne a bomba ativa para atualizar dimensões 3D, peso e Elétrica 2D
            </div>
          </div>
          <button className="modal-close-btn" onClick={closeModal}>
            &times;
          </button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-compact primary"
            onClick={() => {
              if (showAddForm) {
                resetForm();
              } else {
                setShowAddForm(true);
              }
            }}
            style={{ fontSize: '11px', padding: '6px 12px', fontWeight: 700 }}
          >
            {showAddForm ? '✕ Cancelar Formulário' : '➕ Cadastrar Nova Bomba'}
          </button>

          <button
            type="button"
            className="btn-compact"
            onClick={resetWaterPumpPresets}
            style={{ fontSize: '10.5px', padding: '5px 10px' }}
          >
            🔄 Restaurar Padrões
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleSubmit}
            style={{
              background: 'rgba(15, 23, 42, 0.75)',
              border: '1px solid rgba(249, 115, 22, 0.45)',
              borderRadius: '8px',
              padding: '12px',
              marginBottom: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#fb923c' }}>
              {editingId ? '✏️ Editar Bomba Cadastrada' : '➕ Nova Bomba de Água'}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '8px' }}>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Nome / Apelido *
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Shurflo 4008 3.0 GPM"
                  style={inputStyle}
                />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Marca
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="SEAFLO / Shurflo"
                  style={inputStyle}
                />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Modelo
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="SFDP1-030-055-42"
                  style={inputStyle}
                />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '8px' }}>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Tensão (V)
                <input type="number" step="0.1" value={voltage} onChange={(e) => setVoltage(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Vazão (L/m)
                <input type="number" step="0.1" value={flowLpm} onChange={(e) => setFlowLpm(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Pressão (PSI)
                <input type="number" step="1" value={pressurePsi} onChange={(e) => setPressurePsi(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Amp. Nom (A)
                <input type="number" step="0.1" value={nominalAmps} onChange={(e) => setNominalAmps(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Amp. Máx (A)
                <input type="number" step="0.1" value={maxAmps} onChange={(e) => setMaxAmps(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Potência (W)
                <input type="number" step="1" value={watts} onChange={(e) => setWatts(e.target.value)} style={inputStyle} />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Comprimento (mm)
                <input type="number" value={widthMm} onChange={(e) => setWidthMm(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Altura (mm)
                <input type="number" value={heightMm} onChange={(e) => setHeightMm(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Largura (mm)
                <input type="number" value={depthMm} onChange={(e) => setDepthMm(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Peso (kg)
                <input type="number" step="0.1" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} style={inputStyle} />
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="btn-compact" onClick={resetForm}>
                Cancelar
              </button>
              <button type="submit" className="btn-compact primary" style={{ fontWeight: 800 }}>
                {editingId ? '💾 Salvar Alterações' : '✅ Cadastrar Bomba'}
              </button>
            </div>
          </form>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '10px' }}>
          {waterPumpPresets.map((p) => {
            const isActive = p.id === activeWaterPumpPresetId;
            return (
              <div
                key={p.id}
                onClick={() => selectWaterPumpPreset(p.id)}
                style={{
                  cursor: 'pointer',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: isActive ? 'rgba(234, 88, 12, 0.16)' : 'rgba(15, 23, 42, 0.65)',
                  border: isActive ? '1.5px solid #fb923c' : '1px solid rgba(148, 163, 184, 0.25)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 800, color: isActive ? '#fdba74' : '#f8fafc' }}>
                      {isActive ? '✓ ' : ''}
                      {p.name}
                    </div>
                    <div style={{ fontSize: '10px', color: '#94a3b8' }}>
                      {p.brand} · {p.model}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '4px' }} onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="btn-compact"
                      onClick={() => handleStartEdit(p)}
                      style={{ fontSize: '10px', padding: '2px 6px' }}
                      title="Editar bomba"
                    >
                      ✏️
                    </button>
                    {!p.isDefault && (
                      <button
                        type="button"
                        className="btn-compact"
                        onClick={() => removeWaterPumpPreset(p.id)}
                        style={{ fontSize: '10px', padding: '2px 6px', color: '#f87171' }}
                        title="Excluir bomba"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ fontSize: '10px', color: '#cbd5e1', fontFamily: 'var(--font-mono)', lineHeight: 1.45 }}>
                  <div>💧 {p.flowLpm} L/min · {p.pressurePsi} PSI</div>
                  <div>⚡ {p.voltage}V · {p.watts}W · {p.nominalAmps}A (máx {p.maxAmps}A)</div>
                  <div>📐 {p.dimensionsMm.width}×{p.dimensionsMm.height}×{p.dimensionsMm.depth} mm · {p.weightKg} kg</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  marginTop: '3px',
  padding: '5px 7px',
  borderRadius: '5px',
  background: 'rgba(30, 41, 59, 0.9)',
  border: '1px solid rgba(148, 163, 184, 0.3)',
  color: '#fff',
  fontSize: '11px'
};
