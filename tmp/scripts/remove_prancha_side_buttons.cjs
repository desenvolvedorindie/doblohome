const fs = require('fs');

const modalPath = 'src/components/modals/TechnicalDrawingModal.tsx';
let content = fs.readFileSync(modalPath, 'utf8');

const oldAwningToolbar = `          ) : (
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

const newAwningToolbar = `          ) : (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(245, 158, 11, 0.15)',
                border: '1px solid rgba(245, 158, 11, 0.4)',
                borderRadius: '7px',
                padding: '4px 12px',
                fontSize: '11px',
                fontWeight: 800,
                color: '#fbbf24'
              }}
            >
              <span>⛺</span> {isBatwing ? \`Asa de Morcego 270° • \${awningSideLabel} (R=\${awningStats.extensionMm}mm • \${fabricCut.netAreaM2}m²)\` : \`Toldo Reto 2 Pivôs • \${awningSideLabel} (\${awningWidthMm}×\${awningDepthMm}mm)\`}
            </div>
          )}`;

content = content.replace(oldAwningToolbar, newAwningToolbar);

fs.writeFileSync(modalPath, content, 'utf8');
console.log('Botões de seleção removidos da prancha técnica com sucesso! Agora a prancha apenas reflete fielmente a seleção do projeto.');
