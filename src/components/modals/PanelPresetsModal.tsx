import React, { useState } from 'react';
import { useSolar } from '../../context/SolarContext';
import { SolarPanelPreset } from '../../types';

const emptyForm = (): Omit<SolarPanelPreset, 'id' | 'isDefault'> => ({
  name: '',
  brand: '',
  model: '',
  powerWatts: 100,
  vmp: 18.0,
  imp: 5.56,
  voc: 22.0,
  isc: 6.0,
  efficiencyPercent: 22.3,
  cellType: 'Silício Monocristalino',
  material: 'ETFE',
  width: 0.590,
  length: 0.875,
  thickness: 0.003,
  weightKg: 1.8,
  connector: 'MC4',
  features: [],
  description: '',
  hasAluminumFrame: false,
  frameProfileMm: 30,
  frameWidthMm: 30,
  frameColor: 'silver'
});

export const PanelPresetsModal: React.FC = () => {
  const {
    activeModal,
    closeModal,
    panelPresets,
    activePanelPreset,
    selectPanelPreset,
    addPanelPreset,
    updatePanelPreset,
    removePanelPreset,
    resetPanelPresets
  } = useSolar();

  const [view, setView] = useState<'list' | 'new' | 'edit'>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm());

  if (activeModal !== 'panel-presets') return null;

  const handleClose = () => {
    setView('list');
    setEditingId(null);
    setForm(emptyForm());
    closeModal();
  };

  const startNew = () => {
    setForm(emptyForm());
    setEditingId(null);
    setView('new');
  };

  const startEdit = (p: SolarPanelPreset) => {
    if (p.isDefault) return;
    setForm({ ...p } as any);
    setEditingId(p.id);
    setView('edit');
  };

  const handleSave = () => {
    if (!form.name || !form.powerWatts) return;
    if (view === 'new') {
      addPanelPreset(form);
    } else if (view === 'edit' && editingId) {
      updatePanelPreset(editingId, form);
    }
    setView('list');
    setEditingId(null);
    setForm(emptyForm());
  };

  const f = (field: keyof typeof form, value: any) => setForm(prev => ({ ...prev, [field]: value }));

  const accentColors: Record<number, string> = {
    100: '#10b981',
    150: '#06b6d4',
    160: '#f59e0b',
    200: '#3b82f6',
  };
  const accent = (w: number) => accentColors[w] ?? '#f59e0b';

  return (
    <div className="modal-overlay open" onClick={handleClose}>
      <div
        className="modal-window glass-panel"
        style={{ maxWidth: '860px', maxHeight: '90vh', overflowY: 'auto' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="modal-header">
          <div className="modal-title">
            ☀️ Presets de Placas Solares (Flexíveis e Rígidas)
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {view === 'list' && (
              <>
                <button
                  type="button"
                  onClick={resetPanelPresets}
                  title="Restaura a lista oficial de presets padrão (Inohouse 100W, 160W Alumínio, 200W, Resun 150W)"
                  style={{
                    background: 'rgba(245, 158, 11, 0.12)',
                    border: '1px solid rgba(245, 158, 11, 0.4)',
                    color: '#f59e0b',
                    borderRadius: '6px',
                    padding: '5px 10px',
                    fontSize: '12px',
                    cursor: 'pointer',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  ↺ Restaurar Padrões
                </button>
                <button
                  onClick={startNew}
                  style={{
                    background: 'rgba(16, 185, 129, 0.15)',
                    border: '1px solid rgba(16, 185, 129, 0.5)',
                    color: '#10b981',
                    borderRadius: '6px',
                    padding: '5px 12px',
                    fontSize: '12px',
                    cursor: 'pointer',
                    fontWeight: 700
                  }}
                >
                  + Novo Preset
                </button>
              </>
            )}
            {view !== 'list' && (
              <button
                onClick={() => { setView('list'); setForm(emptyForm()); }}
                style={{
                  background: 'rgba(100, 116, 139, 0.15)',
                  border: '1px solid rgba(100, 116, 139, 0.4)',
                  color: '#94a3b8',
                  borderRadius: '6px',
                  padding: '5px 12px',
                  fontSize: '12px',
                  cursor: 'pointer'
                }}
              >
                ← Voltar
              </button>
            )}
            <button className="modal-close-btn" onClick={handleClose}>&times;</button>
          </div>
        </div>

        {/* LISTAGEM DE PRESETS */}
        {view === 'list' && (
          <div style={{ padding: '0 4px' }}>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '14px', lineHeight: 1.5 }}>
              Selecione uma placa fotovoltaica para usar no sistema ou cadastre novos modelos flexíveis ou rígidos com estrutura de alumínio.
              Os modelos padrão não podem ser removidos.
            </p>
            <div style={{ display: 'grid', gap: '10px' }}>
              {panelPresets.map(p => {
                const isActive = p.id === activePanelPreset.id;
                const color = accent(p.powerWatts);
                return (
                  <div
                    key={p.id}
                    onClick={() => selectPanelPreset(p.id)}
                    style={{
                      background: isActive ? `rgba(${hexToRgb(color)}, 0.10)` : 'rgba(15,23,42,0.5)',
                      border: `1px solid ${isActive ? color : 'rgba(100,116,139,0.25)'}`,
                      borderRadius: '10px',
                      padding: '12px 14px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      boxShadow: isActive ? `0 0 12px ${color}30` : 'none'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                          {isActive && (
                            <span style={{
                              background: color,
                              color: '#000',
                              borderRadius: '4px',
                              padding: '1px 7px',
                              fontSize: '9.5px',
                              fontWeight: 800,
                              letterSpacing: '0.05em'
                            }}>✓ ATIVO</span>
                          )}
                          {p.isDefault && (
                            <span style={{
                              background: 'rgba(100,116,139,0.2)',
                              color: '#94a3b8',
                              borderRadius: '4px',
                              padding: '1px 7px',
                              fontSize: '9.5px',
                              fontWeight: 700
                            }}>PADRÃO</span>
                          )}
                          {p.hasAluminumFrame ? (
                            <span style={{
                              background: 'rgba(56, 189, 248, 0.15)',
                              border: '1px solid rgba(56, 189, 248, 0.4)',
                              color: '#38bdf8',
                              borderRadius: '4px',
                              padding: '1px 7px',
                              fontSize: '9.5px',
                              fontWeight: 700
                            }}>
                              🔲 Moldura Alumínio ({p.frameProfileMm || 30}mm)
                            </span>
                          ) : (
                            <span style={{
                              background: 'rgba(234, 179, 8, 0.12)',
                              border: '1px solid rgba(234, 179, 8, 0.3)',
                              color: '#eab308',
                              borderRadius: '4px',
                              padding: '1px 7px',
                              fontSize: '9.5px',
                              fontWeight: 700
                            }}>
                              🍃 Flexível
                            </span>
                          )}
                          <span style={{ fontWeight: 800, fontSize: '13px', color: '#f8fafc' }}>
                            {p.name}
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
                          <span style={{ fontSize: '11px', color: color, fontWeight: 700 }}>{p.powerWatts}W</span>
                          <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                            {Math.round(p.width * 1000)} × {Math.round(p.length * 1000)} mm
                          </span>
                          <span style={{ fontSize: '11px', color: '#94a3b8' }}>{p.weightKg} kg</span>
                          {p.hasAluminumFrame && (
                            <span style={{ fontSize: '11px', color: '#38bdf8', fontWeight: 600 }}>
                              Perfil {p.frameProfileMm || 30}mm ({p.frameColor === 'black' ? 'Preto' : 'Prata'})
                            </span>
                          )}
                          <span style={{ fontSize: '11px', color: '#94a3b8' }}>Voc {p.voc}V</span>
                          <span style={{ fontSize: '11px', color: '#94a3b8' }}>Vmp {p.vmp}V</span>
                          <span style={{ fontSize: '11px', color: '#94a3b8' }}>Imp {p.imp}A</span>
                          <span style={{ fontSize: '11px', color: '#94a3b8' }}>{p.efficiencyPercent}%</span>
                        </div>
                        {p.description && (
                          <p style={{ fontSize: '10.5px', color: '#64748b', lineHeight: 1.4, margin: 0 }}>
                            {p.description}
                          </p>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexShrink: 0, marginTop: '2px' }}>
                        {!p.isDefault && (
                          <>
                            <button
                              onClick={e => { e.stopPropagation(); startEdit(p); }}
                              style={{ background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.4)', color: '#3b82f6', borderRadius: '5px', padding: '4px 9px', fontSize: '11px', cursor: 'pointer' }}
                            >✏️</button>
                            <button
                              onClick={e => { e.stopPropagation(); removePanelPreset(p.id); }}
                              style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', color: '#ef4444', borderRadius: '5px', padding: '4px 9px', fontSize: '11px', cursor: 'pointer' }}
                            >🗑️</button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* FORMULÁRIO: NOVO / EDITAR */}
        {(view === 'new' || view === 'edit') && (
          <div style={{ padding: '0 4px' }}>
            <h4 style={{ color: '#10b981', marginBottom: '14px', fontSize: '13px' }}>
              {view === 'new' ? '+ Cadastrar Nova Placa' : '✏️ Editar Preset'}
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>

              {/* Nome */}
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Nome do Modelo *</label>
                <input
                  value={form.name}
                  onChange={e => f('name', e.target.value)}
                  placeholder="Ex: Placa Solar Flexível 150W Slim"
                  style={inputStyle}
                />
              </div>

              {/* Marca / Modelo */}
              <div>
                <label style={labelStyle}>Marca</label>
                <input value={form.brand ?? ''} onChange={e => f('brand', e.target.value)} placeholder="Ex: Inohouse" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Modelo (SKU)</label>
                <input value={form.model ?? ''} onChange={e => f('model', e.target.value)} placeholder="Ex: JTN-150W" style={inputStyle} />
              </div>

              {/* Seção Estrutura / Moldura de Alumínio */}
              <div style={{
                gridColumn: '1 / -1',
                background: form.hasAluminumFrame ? 'rgba(56, 189, 248, 0.08)' : 'rgba(15, 23, 42, 0.4)',
                border: `1px solid ${form.hasAluminumFrame ? 'rgba(56, 189, 248, 0.35)' : 'rgba(100, 116, 139, 0.2)'}`,
                borderRadius: '8px',
                padding: '12px 14px',
                margin: '2px 0 6px 0'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '12.5px', color: form.hasAluminumFrame ? '#38bdf8' : '#e2e8f0', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span>🔲</span> Possui Estrutura / Moldura de Alumínio?
                    </div>
                    <div style={{ fontSize: '10.5px', color: '#94a3b8', marginTop: '2px', lineHeight: 1.4 }}>
                      Marque caso o painel possua moldura de alumínio perimetral (painéis rígidos tradicionais ou flexíveis estruturados). O modelo 3D renderizará a moldura física e considerará a espessura na folga das bandejas retráteis.
                    </div>
                  </div>
                  <label style={{ position: 'relative', display: 'inline-block', width: '42px', height: '24px', flexShrink: 0, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={!!form.hasAluminumFrame}
                      onChange={e => {
                        const checked = e.target.checked;
                        f('hasAluminumFrame', checked);
                        if (checked) {
                          const profMm = form.frameProfileMm && form.frameProfileMm >= 15 ? form.frameProfileMm : 30;
                          f('frameProfileMm', profMm);
                          f('frameWidthMm', form.frameWidthMm && form.frameWidthMm >= 15 ? form.frameWidthMm : 30);
                          f('frameColor', form.frameColor || 'silver');
                          f('thickness', profMm / 1000);
                        } else {
                          f('thickness', 0.003);
                        }
                      }}
                      style={{ opacity: 0, width: 0, height: 0 }}
                    />
                    <span style={{
                      position: 'absolute',
                      cursor: 'pointer',
                      top: 0, left: 0, right: 0, bottom: 0,
                      backgroundColor: form.hasAluminumFrame ? '#38bdf8' : '#334155',
                      transition: '.2s',
                      borderRadius: '24px'
                    }}>
                      <span style={{
                        position: 'absolute',
                        content: '""',
                        height: '18px',
                        width: '18px',
                        left: form.hasAluminumFrame ? '20px' : '3px',
                        bottom: '3px',
                        backgroundColor: '#fff',
                        transition: '.2s',
                        borderRadius: '50%'
                      }} />
                    </span>
                  </label>
                </div>

                {form.hasAluminumFrame && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid rgba(56, 189, 248, 0.2)' }}>
                    <div>
                      <label style={labelStyle}>Altura do Perfil / Moldura (mm) *</label>
                      <input
                        type="number"
                        min="15"
                        max="60"
                        value={form.frameProfileMm || 30}
                        onChange={e => {
                          const val = Number(e.target.value);
                          f('frameProfileMm', val);
                          f('thickness', val / 1000);
                        }}
                        placeholder="Ex: 30"
                        style={inputStyle}
                      />
                      <span style={{ fontSize: '9px', color: '#64748b' }}>Padrão mercado: 30mm ou 35mm</span>
                    </div>
                    <div>
                      <label style={labelStyle}>Largura da Borda / Aba (mm)</label>
                      <input
                        type="number"
                        min="15"
                        max="50"
                        value={form.frameWidthMm || 30}
                        onChange={e => f('frameWidthMm', Number(e.target.value))}
                        placeholder="Ex: 30"
                        style={inputStyle}
                      />
                      <span style={{ fontSize: '9px', color: '#64748b' }}>Largura da aba perimetral</span>
                    </div>
                    <div>
                      <label style={labelStyle}>Acabamento da Moldura</label>
                      <select
                        value={form.frameColor || 'silver'}
                        onChange={e => f('frameColor', e.target.value as 'silver' | 'black')}
                        style={{ ...inputStyle, cursor: 'pointer' }}
                      >
                        <option value="silver">Alumínio Prata (Anodizado Natural)</option>
                        <option value="black">Alumínio Preto (Black Frame)</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* Dimensões físicas */}
              <div>
                <label style={labelStyle}>Largura (mm) *</label>
                <input type="number" value={Math.round(form.width * 1000)} onChange={e => f('width', Number(e.target.value) / 1000)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Comprimento (mm) *</label>
                <input type="number" value={Math.round(form.length * 1000)} onChange={e => f('length', Number(e.target.value) / 1000)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Espessura (mm)</label>
                <input type="number" step="0.5" value={Math.round(form.thickness * 1000)} onChange={e => f('thickness', Number(e.target.value) / 1000)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Peso (kg) *</label>
                <input type="number" step="0.1" value={form.weightKg} onChange={e => f('weightKg', Number(e.target.value))} style={inputStyle} />
              </div>

              {/* Dados elétricos */}
              <div>
                <label style={labelStyle}>Potência Nominal (W) *</label>
                <input type="number" value={form.powerWatts} onChange={e => f('powerWatts', Number(e.target.value))} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Eficiência (%)</label>
                <input type="number" step="0.1" value={form.efficiencyPercent} onChange={e => f('efficiencyPercent', Number(e.target.value))} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Voc — Tensão de Circuito Aberto (V)</label>
                <input type="number" step="0.01" value={form.voc} onChange={e => f('voc', Number(e.target.value))} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Vmp — Tensão na Pot. Máxima (V)</label>
                <input type="number" step="0.01" value={form.vmp} onChange={e => f('vmp', Number(e.target.value))} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Isc — Corrente de Curto-Circuito (A)</label>
                <input type="number" step="0.01" value={form.isc} onChange={e => f('isc', Number(e.target.value))} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Imp — Corrente na Pot. Máxima (A)</label>
                <input type="number" step="0.01" value={form.imp} onChange={e => f('imp', Number(e.target.value))} style={inputStyle} />
              </div>

              {/* Tipo de célula / material */}
              <div>
                <label style={labelStyle}>Tipo de Célula</label>
                <input value={form.cellType} onChange={e => f('cellType', e.target.value)} placeholder="Ex: Silício Monocristalino" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Material / Encapsulante</label>
                <input value={form.material} onChange={e => f('material', e.target.value)} placeholder="Ex: ETFE, TPT, Polímero" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Número de Células</label>
                <input type="number" value={form.cellCount ?? ''} onChange={e => f('cellCount', e.target.value ? Number(e.target.value) : undefined)} placeholder="Ex: 32 ou 60" style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Conector</label>
                <input value={form.connector ?? ''} onChange={e => f('connector', e.target.value)} placeholder="Ex: MC4, Anderson" style={inputStyle} />
              </div>

              {/* Descrição */}
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Descrição (opcional)</label>
                <textarea
                  value={form.description ?? ''}
                  onChange={e => f('description', e.target.value)}
                  placeholder="Descrição e aplicações recomendadas da placa..."
                  rows={3}
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '18px', justifyContent: 'flex-end' }}>
              <button onClick={() => { setView('list'); setForm(emptyForm()); }} style={btnSecondary}>Cancelar</button>
              <button
                onClick={handleSave}
                disabled={!form.name || !form.powerWatts}
                style={{ ...btnPrimary, opacity: (!form.name || !form.powerWatts) ? 0.5 : 1 }}
              >
                {view === 'new' ? '+ Cadastrar Preset' : '✔ Salvar Alterações'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

function hexToRgb(hex: string): string {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return '100,116,139';
  return `${parseInt(result[1], 16)},${parseInt(result[2], 16)},${parseInt(result[3], 16)}`;
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '10px',
  color: '#64748b',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  marginBottom: '4px'
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  background: 'rgba(15,23,42,0.6)',
  border: '1px solid rgba(100,116,139,0.3)',
  borderRadius: '6px',
  padding: '7px 10px',
  color: '#f8fafc',
  fontSize: '12px',
  outline: 'none'
};

const btnPrimary: React.CSSProperties = {
  background: 'rgba(16,185,129,0.15)',
  border: '1px solid rgba(16,185,129,0.5)',
  color: '#10b981',
  borderRadius: '6px',
  padding: '7px 16px',
  fontSize: '12px',
  cursor: 'pointer',
  fontWeight: 700
};

const btnSecondary: React.CSSProperties = {
  background: 'rgba(100,116,139,0.12)',
  border: '1px solid rgba(100,116,139,0.3)',
  color: '#94a3b8',
  borderRadius: '6px',
  padding: '7px 16px',
  fontSize: '12px',
  cursor: 'pointer'
};

