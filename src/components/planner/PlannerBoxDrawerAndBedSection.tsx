import React from 'react';
import {
  BoxSlideDirection,
  getAvailableSlideDirections,
  InternalBoxItem,
} from '../../types';

interface PlannerBoxDrawerAndBedSectionProps {
  selectedBox: InternalBoxItem;
  internalBoxes: InternalBoxItem[];
  defaultGridHeightMm: number;
  updateInternalBox: (id: string, patch: Partial<InternalBoxItem>) => void;
}

export const PlannerBoxDrawerAndBedSection: React.FC<PlannerBoxDrawerAndBedSectionProps> = ({
  selectedBox,
  internalBoxes,
  defaultGridHeightMm,
  updateInternalBox,
}) => {
  const isDrawerOrTray = selectedBox.type === 'drawer' || selectedBox.type === 'slide_tray';
  const isSlideTray = selectedBox.type === 'slide_tray' || selectedBox.drawerMode === 'slide_tray';
  const boxHMm = selectedBox.heightMm ?? defaultGridHeightMm ?? 400;
  const maxTrayHMm = Math.max(80, boxHMm - 30);
  const trayHMm = Math.max(20, Math.min(maxTrayHMm, selectedBox.slideTrayHeightMm ?? 45));
  const hasSlides = selectedBox.slideTrayHasSlides ?? selectedBox.slideTrayRunner !== 'wheels';
  const hasWheels = selectedBox.slideTrayHasWheels ?? selectedBox.slideTrayRunner === 'wheels';
  const slideDirs = isDrawerOrTray ? getAvailableSlideDirections(selectedBox, internalBoxes) : [];
  const currentDir = selectedBox.slideDirection || slideDirs.find((d) => d.isAvailable)?.direction || 'rear';

  return (
    <>
      {selectedBox.type === 'open' && (
        <>
          <div style={{ gridColumn: '1 / -1', background: 'rgba(15, 23, 42, 0.4)', padding: '8px 10px', borderRadius: '6px', border: '1px solid rgba(56, 189, 248, 0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#38bdf8' }}>📚 Prateleiras do Nicho c/ Beradinha:</span>
              <span style={{ fontSize: '9.5px', color: '#94a3b8' }}>
                {selectedBox.openShelves || 0} {(selectedBox.openShelves || 0) === 1 ? 'Prateleira' : 'Prateleiras'}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
              {[0, 1, 2, 3].map((num) => (
                <button
                  key={num}
                  type="button"
                  className={`btn-compact ${(selectedBox.openShelves || 0) === num ? 'active' : ''}`}
                  onClick={() => updateInternalBox(selectedBox.id, { openShelves: num })}
                  style={{ fontSize: '11px', padding: '6px 4px', fontWeight: 700 }}
                >
                  {num === 0 ? 'Vão Livre' : `${num} ${num === 1 ? 'Prat.' : 'Prats.'}`}
                </button>
              ))}
            </div>
            <div style={{ fontSize: '9px', color: '#64748b', marginTop: '4px' }}>
              💡 Toda prateleira do nicho inclui automaticamente uma beradinha anti-queda (25mm) para impedir a queda de objetos durante as viagens.
            </div>
          </div>

          <div style={{ gridColumn: '1 / -1', marginTop: '-2px' }}>
            <button
              type="button"
              className="btn-compact"
              onClick={() => updateInternalBox(selectedBox.id, { type: 'slide_tray', drawerMode: 'slide_tray' })}
              style={{
                width: '100%',
                padding: '6px 10px',
                fontSize: '11px',
                fontWeight: 700,
                color: '#38bdf8',
                borderColor: 'rgba(56, 189, 248, 0.4)',
                background: 'rgba(15, 23, 42, 0.6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
              title="Transformar este nicho em uma bandeja com corrediças telescópicas"
            >
              <span>🛝</span>
              <span>Colocar em Corrediça Telescópica (Bandeja Deslizante)</span>
            </button>
          </div>
        </>
      )}

      {isDrawerOrTray && (
        <>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ fontSize: '10px', color: '#38bdf8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
              🛝 Tipo de Móvel na Corrediça:
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              <button
                type="button"
                className={`btn-compact ${isSlideTray ? 'active' : ''}`}
                onClick={() => updateInternalBox(selectedBox.id, { type: 'slide_tray', drawerMode: 'slide_tray' })}
                style={{
                  fontSize: '11px',
                  padding: '7px 6px',
                  fontWeight: 700,
                  background: isSlideTray ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.3), rgba(37, 99, 235, 0.4))' : undefined,
                }}
              >
                🛝 Bandeja Rasa (Geladeira/Fogão)
              </button>
              <button
                type="button"
                className={`btn-compact ${!isSlideTray ? 'active' : ''}`}
                onClick={() => updateInternalBox(selectedBox.id, { type: 'drawer', drawerMode: 'drawer' })}
                style={{
                  fontSize: '11px',
                  padding: '7px 6px',
                  fontWeight: 700,
                  background: !isSlideTray ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.3), rgba(37, 99, 235, 0.4))' : undefined,
                }}
              >
                📦 Gavetão Fechado Alto
              </button>
            </div>
            <div style={{ fontSize: '9.5px', color: '#94a3b8', marginTop: '4px' }}>
              {isSlideTray
                ? `• Bandeja rasa com abas de contenção (${selectedBox.slideTrayHeightMm ?? 45}mm) em compensado naval e corrediças telescópicas pesadas.`
                : '• Gavetão fechado tradicional com laterais altas e frente total em compensado naval 15mm.'}
            </div>

            {isSlideTray && (
              <div style={{ marginTop: '8px', padding: '7px 8px', background: 'rgba(15, 23, 42, 0.45)', borderRadius: '6px', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#94a3b8', marginBottom: '3px' }}>
                  <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>Altura das Abas da Bandeja Rasa:</span>
                  <span style={{ fontWeight: 800, color: '#38bdf8' }}>{trayHMm} mm</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max={maxTrayHMm}
                  step="5"
                  value={trayHMm}
                  onChange={(e) => updateInternalBox(selectedBox.id, { slideTrayHeightMm: parseInt(e.target.value, 10) })}
                  style={{ width: '100%' }}
                />

                <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(148, 163, 184, 0.2)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-main)' }}>🛞 Sistema de Deslizamento (pode marcar os 2):</span>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className={`btn-compact ${hasSlides ? 'active' : ''}`}
                      onClick={() => {
                        const nextSlides = !hasSlides;
                        updateInternalBox(selectedBox.id, {
                          slideTrayHasSlides: nextSlides,
                          slideTrayHasWheels: !nextSlides && !hasWheels ? true : hasWheels,
                        });
                      }}
                      style={{ flex: 1, fontSize: '10px', padding: '4px 6px' }}
                    >
                      {hasSlides ? '✓ ' : ''}Corrediça Telescópica
                    </button>
                    <button
                      type="button"
                      className={`btn-compact ${hasWheels ? 'active' : ''}`}
                      onClick={() => {
                        const nextWheels = !hasWheels;
                        updateInternalBox(selectedBox.id, {
                          slideTrayHasWheels: nextWheels,
                          slideTrayHasSlides: !nextWheels && !hasSlides ? true : hasSlides,
                        });
                      }}
                      style={{ flex: 1, fontSize: '10px', padding: '4px 6px' }}
                      title="Mini rodinhas de aço Ø12,7mm com altura de montagem 13mm"
                    >
                      {hasWheels ? '✓ ' : ''}Mini Rodinhas (13mm)
                    </button>
                  </div>
                  {hasWheels && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10px', color: 'var(--text-muted)' }}>
                      <span style={{ fontWeight: 700 }}>Rodinhas por lado:</span>
                      {[2, 3, 4].map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={`btn-compact ${(selectedBox.slideTrayWheelsPerSide ?? 2) === n ? 'active' : ''}`}
                          onClick={() => updateInternalBox(selectedBox.id, { slideTrayWheelsPerSide: n })}
                          style={{ fontSize: '10px', padding: '3px 8px' }}
                        >
                          {n}
                        </button>
                      ))}
                      <span>({2 * (selectedBox.slideTrayWheelsPerSide ?? 2)} un. no total)</span>
                    </div>
                  )}
                </div>

                <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid rgba(148, 163, 184, 0.2)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-main)' }}>🪜 Tampo c/ Dobradiça (Abrir p/ Cima):</span>
                    <button
                      type="button"
                      className={`btn-compact ${selectedBox.slideTrayTopHinged ? 'active' : ''}`}
                      onClick={() => {
                        const nextHinged = !selectedBox.slideTrayTopHinged;
                        updateInternalBox(selectedBox.id, {
                          slideTrayTopHinged: nextHinged,
                          slideTrayHingeDirection: selectedBox.slideTrayHingeDirection || 'rear',
                          isSlideTrayLidOpen: nextHinged ? Boolean(selectedBox.isSlideTrayLidOpen) : false,
                          ...(nextHinged && selectedBox.panels?.top === false ? { panels: { ...selectedBox.panels, top: true } } : {}),
                        });
                      }}
                      style={{ fontSize: '10px', padding: '3px 8px', fontWeight: 700 }}
                    >
                      {selectedBox.slideTrayTopHinged ? '✓ Dobradiça Ativa' : 'Ativar Dobradiça'}
                    </button>
                  </div>
                  {selectedBox.slideTrayTopHinged && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '6px', alignItems: 'center' }}>
                      <select
                        value={selectedBox.slideTrayHingeDirection || 'rear'}
                        onChange={(e) => updateInternalBox(selectedBox.id, { slideTrayHingeDirection: e.target.value as BoxSlideDirection })}
                        style={{
                          background: 'rgba(30, 41, 59, 0.9)',
                          border: '1px solid rgba(56, 189, 248, 0.45)',
                          color: '#ffffff',
                          padding: '4px 6px',
                          borderRadius: '5px',
                          fontSize: '10.5px',
                          fontWeight: 600,
                        }}
                      >
                        <option value="rear">▼ Dobradiça Traseira</option>
                        <option value="front">▲ Dobradiça Dianteira</option>
                        <option value="left">◄ Dobradiça Esquerda</option>
                        <option value="right">► Dobradiça Direita</option>
                      </select>
                      <button
                        type="button"
                        className={`btn-compact ${selectedBox.isSlideTrayLidOpen ? 'active accent-amber' : ''}`}
                        onClick={() => updateInternalBox(selectedBox.id, { isSlideTrayLidOpen: !selectedBox.isSlideTrayLidOpen })}
                        style={{ fontSize: '10px', padding: '4px 10px', fontWeight: 700, whiteSpace: 'nowrap' }}
                      >
                        {selectedBox.isSlideTrayLidOpen ? '⬇️ Fechar Tampo' : '⬆️ Abrir Tampo'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div style={{ gridColumn: '1 / -1', background: 'rgba(15, 23, 42, 0.45)', padding: '10px', borderRadius: '8px', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <label style={{ fontSize: '10.5px', color: '#38bdf8', fontWeight: 700, margin: 0 }}>🛝 Direção de Abertura da Corrediça:</label>
              <button
                type="button"
                className="btn-compact"
                onClick={() => updateInternalBox(selectedBox.id, { isOpen: !selectedBox.isOpen })}
                style={{
                  fontSize: '10.5px',
                  padding: '4px 10px',
                  fontWeight: 700,
                  background: selectedBox.isOpen
                    ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                    : 'linear-gradient(135deg, #0284c7 0%, #2563eb 100%)',
                  borderColor: selectedBox.isOpen ? '#34d399' : '#38bdf8',
                  color: '#ffffff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
                title="Testar deslizamento da corrediça no modelo 3D (leva a geladeira/fogareiro junto)"
              >
                <span>{selectedBox.isOpen ? '📥' : '🛝'}</span>
                <span>{selectedBox.isOpen ? 'Recolher Corrediça (Fechar)' : 'Puxar Corrediça (Abrir)'}</span>
              </button>
            </div>
            <select
              value={currentDir}
              onChange={(e) => updateInternalBox(selectedBox.id, { slideDirection: e.target.value as BoxSlideDirection })}
              style={{
                width: '100%',
                background: 'rgba(30, 41, 59, 0.9)',
                border: '1px solid rgba(56, 189, 248, 0.45)',
                color: '#ffffff',
                padding: '6px 10px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              {slideDirs.map((d) => (
                <option key={d.direction} value={d.direction} disabled={!d.isAvailable} style={{ color: d.isAvailable ? '#ffffff' : '#94a3b8' }}>
                  {d.icon} {d.label} {d.isAvailable ? '• [LIVRE]' : `• [BLOQUEADA por ${d.blockedBy}]`}
                </option>
              ))}
            </select>
            <div style={{ fontSize: '9.5px', color: '#94a3b8', marginTop: '5px' }}>
              💡 Apenas direções desobstruídas (vazias) podem ser selecionadas. A geladeira ou fogão acompanha a corrediça na abertura.
            </div>
            <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid rgba(56, 189, 248, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <label style={{ fontSize: '11px', color: 'var(--text-main)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', margin: 0 }}>
                <input
                  type="checkbox"
                  checked={selectedBox.drawerHandle ?? true}
                  onChange={(e) => updateInternalBox(selectedBox.id, { drawerHandle: e.target.checked })}
                  style={{ accentColor: '#38bdf8', width: '15px', height: '15px', cursor: 'pointer' }}
                />
                <span>🚪 Puxador Náutico Frontal</span>
              </label>
              <span style={{ fontSize: '9.5px', color: (selectedBox.drawerHandle ?? true) ? '#38bdf8' : '#94a3b8', fontWeight: 700 }}>
                {(selectedBox.drawerHandle ?? true) ? 'Com Puxador Metálico' : 'Sem Puxador (Toque / Cava)'}
              </span>
            </div>
          </div>
        </>
      )}

      {selectedBox.type === 'slat_bed' && (
        <div style={{ gridColumn: '1 / -1' }}>
          <label style={{ fontSize: '10px', color: '#38bdf8', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
            Modo Construtivo da Cama:
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <button
              type="button"
              className={`btn-compact ${(selectedBox.bedMode || 'slat') === 'slat' ? 'active' : ''}`}
              onClick={() => updateInternalBox(selectedBox.id, { bedMode: 'slat' })}
              style={{
                fontSize: '11px',
                padding: '8px 6px',
                fontWeight: 700,
                background: (selectedBox.bedMode || 'slat') === 'slat' ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.3), rgba(37, 99, 235, 0.4))' : undefined,
              }}
            >
              🛏️ Retrátil c/ Ripas
            </button>
            <button
              type="button"
              className={`btn-compact ${selectedBox.bedMode === 'hinged' ? 'active' : ''}`}
              onClick={() => updateInternalBox(selectedBox.id, { bedMode: 'hinged' })}
              style={{
                fontSize: '11px',
                padding: '8px 6px',
                fontWeight: 700,
                background: selectedBox.bedMode === 'hinged' ? 'linear-gradient(135deg, rgba(56, 189, 248, 0.3), rgba(37, 99, 235, 0.4))' : undefined,
              }}
            >
              🚪 Articulada c/ Dobradiça
            </button>
          </div>
          <div style={{ fontSize: '9.5px', color: '#94a3b8', marginTop: '4px' }}>
            {selectedBox.bedMode === 'hinged'
              ? '• Folha dobrável em compensado com dobradiças contínuas que rebate 180° e pés articulados de apoio.'
              : '• Estrado de ripamento retrátil intercalado em formato de pente com quadro móvel em L invertido.'}
          </div>
          <div style={{ marginTop: '8px', paddingTop: '6px', borderTop: '1px solid rgba(56, 189, 248, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <label style={{ fontSize: '11px', color: 'var(--text-main)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', margin: 0 }}>
              <input
                type="checkbox"
                checked={selectedBox.bedHandle !== undefined ? selectedBox.bedHandle : selectedBox.drawerHandle ?? true}
                onChange={(e) => updateInternalBox(selectedBox.id, { bedHandle: e.target.checked, drawerHandle: e.target.checked })}
                style={{ accentColor: '#38bdf8', width: '15px', height: '15px', cursor: 'pointer' }}
              />
              <span>🚪 Puxador para Puxar a Cama (Longarina Móvel)</span>
            </label>
            <span style={{ fontSize: '9.5px', color: (selectedBox.bedHandle !== undefined ? selectedBox.bedHandle : selectedBox.drawerHandle ?? true) ? '#38bdf8' : '#94a3b8', fontWeight: 700 }}>
              {(selectedBox.bedHandle !== undefined ? selectedBox.bedHandle : selectedBox.drawerHandle ?? true) ? 'Com Puxador' : 'Sem Puxador'}
            </span>
          </div>
        </div>
      )}
    </>
  );
};
