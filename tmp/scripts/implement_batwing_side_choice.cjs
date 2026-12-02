const fs = require('fs');

const modalPath = 'src/components/modals/TechnicalDrawingModal.tsx';
let modalContent = fs.readFileSync(modalPath, 'utf8');

// 1. Destructure setAwning from useSolar
modalContent = modalContent.replace(
  'awning,\n  } = useSolar();',
  'awning,\n    setAwning,\n  } = useSolar();'
);

// 2. Add side helper variables
const oldVars = `  const awningStats = extractAwningHardwareStats(awning);
  const isBatwing = awningStats.type === 'batwing_270';
  const awningWidthMm = awningStats.lengthMm;
  const awningDepthMm = awningStats.type === 'rear' ? awningStats.lengthMm : awningStats.extensionMm;
  const fabricCut = awningStats.fabricCut;`;

const newVars = `  const awningStats = extractAwningHardwareStats(awning);
  const isBatwing = awningStats.type === 'batwing_270';
  const isBatwingDriver = isBatwing && awning.side === 'driver';
  const awningSideLabel = isBatwing
    ? (isBatwingDriver ? 'Lado Esquerdo (Motorista)' : 'Lado Direito (Passageiro)')
    : (awning.side === 'rear' ? 'Traseira' : (awning.side === 'driver' ? 'Motorista' : 'Passageiro'));
  const awningWidthMm = awningStats.lengthMm;
  const awningDepthMm = awningStats.type === 'rear' ? awningStats.lengthMm : awningStats.extensionMm;
  const fabricCut = awningStats.fabricCut;`;

modalContent = modalContent.replace(oldVars, newVars);

// 3. Update Toolbar to include Side Selector for Awning
const oldAwningToolbar = `          ) : (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(245, 158, 11, 0.15)',
                border: '1px solid rgba(245, 158, 11, 0.4)',
                borderRadius: '7px',
                padding: '4px 10px',
                fontSize: '11px',
                fontWeight: 800,
                color: '#fbbf24'
              }}
            >
              <span>⛺</span> {isBatwing ? \`Asa de Morcego 270° (R=\${awningStats.extensionMm}mm • \${fabricCut.netAreaM2}m²)\` : \`Desdobrado 100% (\${awningWidthMm}×\${awningDepthMm}mm)\`}
            </div>
          )}`;

const newAwningToolbar = `          ) : (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'rgba(245, 158, 11, 0.15)',
                  border: '1px solid rgba(245, 158, 11, 0.4)',
                  borderRadius: '7px',
                  padding: '4px 10px',
                  fontSize: '11px',
                  fontWeight: 800,
                  color: '#fbbf24'
                }}
              >
                <span>⛺</span> {isBatwing ? \`Asa de Morcego 270° (R=\${awningStats.extensionMm}mm • \${fabricCut.netAreaM2}m²)\` : \`Desdobrado 100% (\${awningWidthMm}×\${awningDepthMm}mm)\`}
              </div>

              {/* Seletor Rápido de Lado (Direito vs Esquerdo) */}
              <div
                style={{
                  display: 'inline-flex',
                  background: 'rgba(255, 255, 255, 0.08)',
                  borderRadius: '7px',
                  padding: '2px',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  gap: '3px'
                }}
              >
                <button
                  type="button"
                  onClick={() => setAwning({ side: 'passenger' })}
                  style={{
                    background: awning.side !== 'driver' ? '#0284c7' : 'transparent',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '5px',
                    padding: '4px 10px',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: awning.side !== 'driver' ? '0 2px 8px rgba(2, 132, 199, 0.4)' : 'none'
                  }}
                  title="Montar toldo asa de morcego no lado direito (passageiro)"
                >
                  👉 Direita (Passageiro)
                </button>
                <button
                  type="button"
                  onClick={() => setAwning({ side: 'driver' })}
                  style={{
                    background: awning.side === 'driver' ? '#0284c7' : 'transparent',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '5px',
                    padding: '4px 10px',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: awning.side === 'driver' ? '0 2px 8px rgba(2, 132, 199, 0.4)' : 'none'
                  }}
                  title="Montar toldo asa de morcego no lado esquerdo (motorista)"
                >
                  👈 Esquerda (Motorista)
                </button>
              </div>
            </div>
          )}`;

modalContent = modalContent.replace(oldAwningToolbar, newAwningToolbar);

fs.writeFileSync(modalPath, modalContent, 'utf8');
console.log('TechnicalDrawingModal: toolbar e setAwning atualizados!');
