import React, { useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import { InverterPreset } from '../../types';

export const InverterPresetsModal: React.FC = () => {
  const {
    activeModal,
    closeModal,
    inverterPresets,
    activeInverterPresetId,
    selectInverterPreset,
    addInverterPreset,
    updateInverterPreset,
    removeInverterPreset,
    resetInverterPresets
  } = useSolar();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [dcVoltage, setDcVoltage] = useState('12.8');
  const [acVoltage, setAcVoltage] = useState('220');
  const [continuousWatts, setContinuousWatts] = useState('2000');
  const [peakWatts, setPeakWatts] = useState('4000');
  const [maxInputAmps, setMaxInputAmps] = useState('237');
  const [nominalOutputAmps, setNominalOutputAmps] = useState('9.1');
  const [peakOutputAmps, setPeakOutputAmps] = useState('18.2');
  const [efficiencyPct, setEfficiencyPct] = useState('92');
  const [recommendedWireMm2, setRecommendedWireMm2] = useState('70');
  const [recommendedFuseAmps, setRecommendedFuseAmps] = useState('250');
  const [waveform, setWaveform] = useState<'Senoidal Pura' | 'Onda Modificada'>('Senoidal Pura');
  const [widthMm, setWidthMm] = useState('275');
  const [heightMm, setHeightMm] = useState('78');
  const [depthMm, setDepthMm] = useState('320');
  const [weightKg, setWeightKg] = useState('3.8');
  const [description, setDescription] = useState('');

  if (activeModal !== 'inverter-presets') return null;

  const resetForm = () => {
    setName('');
    setBrand('');
    setModel('');
    setDcVoltage('12.8');
    setAcVoltage('220');
    setContinuousWatts('2000');
    setPeakWatts('4000');
    setMaxInputAmps('237');
    setNominalOutputAmps('9.1');
    setPeakOutputAmps('18.2');
    setEfficiencyPct('92');
    setRecommendedWireMm2('70');
    setRecommendedFuseAmps('250');
    setWaveform('Senoidal Pura');
    setWidthMm('275');
    setHeightMm('78');
    setDepthMm('320');
    setWeightKg('3.8');
    setDescription('');
    setEditingId(null);
    setShowAddForm(false);
  };

  const handleStartEdit = (preset: InverterPreset) => {
    setEditingId(preset.id);
    setName(preset.name);
    setBrand(preset.brand);
    setModel(preset.model);
    setDcVoltage(String(preset.dcVoltage));
    setAcVoltage(String(preset.acVoltage));
    setContinuousWatts(String(preset.continuousWatts));
    setPeakWatts(String(preset.peakWatts));
    setMaxInputAmps(String(preset.maxInputAmps));
    setNominalOutputAmps(String(preset.nominalOutputAmps));
    setPeakOutputAmps(String(preset.peakOutputAmps));
    setEfficiencyPct(String(preset.efficiencyPct));
    setRecommendedWireMm2(String(preset.recommendedWireMm2));
    setRecommendedFuseAmps(String(preset.recommendedFuseAmps));
    setWaveform(preset.waveform);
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

    const watts = parseFloat(continuousWatts) || 2000;
    const acV = parseFloat(acVoltage) || 220;
    const dcV = parseFloat(dcVoltage) || 12.8;

    const payload: Omit<InverterPreset, 'id' | 'isDefault'> = {
      name: name.trim(),
      brand: brand.trim() || 'Spark Usina',
      model: model.trim() || `Inversor ${watts}W ${dcV}V/${acV}V`,
      dcVoltage: dcV,
      acVoltage: acV,
      continuousWatts: watts,
      peakWatts: parseFloat(peakWatts) || watts * 2,
      maxInputAmps: parseFloat(maxInputAmps) || Math.round(watts / (dcV * 0.85)),
      nominalOutputAmps: parseFloat(nominalOutputAmps) || +(watts / acV).toFixed(1),
      peakOutputAmps: parseFloat(peakOutputAmps) || +((watts * 2) / acV).toFixed(1),
      efficiencyPct: parseFloat(efficiencyPct) || 92,
      recommendedWireMm2: parseFloat(recommendedWireMm2) || 70,
      recommendedFuseAmps: parseFloat(recommendedFuseAmps) || 250,
      waveform,
      dimensionsMm: {
        width: parseInt(widthMm, 10) || 275,
        height: parseInt(heightMm, 10) || 78,
        depth: parseInt(depthMm, 10) || 320
      },
      weightKg: parseFloat(weightKg) || 3.8,
      description: description.trim() || `Inversor ${waveform} ${watts}W ${dcV}V → ${acV}V`
    };

    if (editingId) {
      updateInverterPreset(editingId, payload);
    } else {
      addInverterPreset(payload);
    }
    resetForm();
  };

  return (
    <div className="modal-overlay open" onClick={closeModal}>
      <div
        className="modal-window glass-panel"
        style={{ maxWidth: '860px', maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <div className="modal-title">⚡ Catálogo de Inversores (DC → AC)</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Cadastre novos modelos ou alterne o inversor ativo para atualizar dimensões 3D, peso e Elétrica 2D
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
            {showAddForm ? '✕ Cancelar Formulário' : '➕ Cadastrar Novo Inversor'}
          </button>

          <button
            type="button"
            className="btn-compact"
            onClick={resetInverterPresets}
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
              border: '1px solid rgba(34, 197, 94, 0.45)',
              borderRadius: '8px',
              padding: '12px',
              marginBottom: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 800, color: '#4ade80' }}>
              {editingId ? '✏️ Editar Inversor Cadastrado' : '➕ Novo Inversor de Tensão'}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '8px' }}>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Nome / Apelido *
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Usina Connect 2000W 12V/220V"
                  style={inputStyle}
                />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Marca
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Spark Usina"
                  style={inputStyle}
                />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Modelo
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="Connect 2000W"
                  style={inputStyle}
                />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '8px' }}>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Entrada DC (V)
                <input type="number" step="0.1" value={dcVoltage} onChange={(e) => setDcVoltage(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Saída AC (V)
                <input type="number" step="1" value={acVoltage} onChange={(e) => setAcVoltage(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Potência Cont. (W)
                <input type="number" step="10" value={continuousWatts} onChange={(e) => setContinuousWatts(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Pico (W)
                <input type="number" step="10" value={peakWatts} onChange={(e) => setPeakWatts(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Ent. Máx (A)
                <input type="number" step="1" value={maxInputAmps} onChange={(e) => setMaxInputAmps(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Eficiência (%)
                <input type="number" step="1" value={efficiencyPct} onChange={(e) => setEfficiencyPct(e.target.value)} style={inputStyle} />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Saída Nom. AC (A)
                <input type="number" step="0.1" value={nominalOutputAmps} onChange={(e) => setNominalOutputAmps(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Cabo DC Rec. (mm²)
                <input type="number" step="1" value={recommendedWireMm2} onChange={(e) => setRecommendedWireMm2(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Fusível DC Rec. (A)
                <input type="number" step="5" value={recommendedFuseAmps} onChange={(e) => setRecommendedFuseAmps(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Tipo de Onda
                <select value={waveform} onChange={(e) => setWaveform(e.target.value as 'Senoidal Pura' | 'Onda Modificada')} style={inputStyle}>
                  <option value="Senoidal Pura">Senoidal Pura</option>
                  <option value="Onda Modificada">Onda Modificada</option>
                </select>
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Largura (mm)
                <input type="number" value={widthMm} onChange={(e) => setWidthMm(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Altura (mm)
                <input type="number" value={heightMm} onChange={(e) => setHeightMm(e.target.value)} style={inputStyle} />
              </label>
              <label style={{ fontSize: '10px', color: '#cbd5e1' }}>
                Profundidade (mm)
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
                {editingId ? '💾 Salvar Alterações' : '✅ Cadastrar Inversor'}
              </button>
            </div>
          </form>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '10px' }}>
          {inverterPresets.map((p) => {
            const isActive = p.id === activeInverterPresetId;
            return (
              <div
                key={p.id}
                onClick={() => selectInverterPreset(p.id)}
                style={{
                  cursor: 'pointer',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: isActive ? 'rgba(34, 197, 94, 0.14)' : 'rgba(15, 23, 42, 0.65)',
                  border: isActive ? '1.5px solid #4ade80' : '1px solid rgba(148, 163, 184, 0.25)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 800, color: isActive ? '#86efac' : '#f8fafc' }}>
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
                      title="Editar inversor"
                    >
                      ✏️
                    </button>
                    {!p.isDefault && (
                      <button
                        type="button"
                        className="btn-compact"
                        onClick={() => removeInverterPreset(p.id)}
                        style={{ fontSize: '10px', padding: '2px 6px', color: '#f87171' }}
                        title="Excluir inversor"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ fontSize: '10px', color: '#cbd5e1', fontFamily: 'var(--font-mono)', lineHeight: 1.45 }}>
                  <div>⚡ {p.continuousWatts}W cont. (Pico {p.peakWatts}W) · {p.waveform}</div>
                  <div>🔌 {p.dcVoltage}V (máx {p.maxInputAmps}A) → {p.acVoltage}V ({p.nominalOutputAmps}A) · {p.efficiencyPct}%</div>
                  <div>🛡️ Cabo {p.recommendedWireMm2}mm² · Fusível {p.recommendedFuseAmps}A</div>
                  <div>📐 {p.dimensionsMm.depth}×{p.dimensionsMm.width}×{p.dimensionsMm.height} mm · {p.weightKg} kg</div>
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
