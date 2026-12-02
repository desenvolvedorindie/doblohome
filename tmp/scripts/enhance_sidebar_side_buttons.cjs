const fs = require('fs');

const path = 'src/components/sidebar/SidebarAwningSection.tsx';
let content = fs.readFileSync(path, 'utf8');

const oldSideBtns = `                /* 2 Lados para Asa de Morcego: Passageiro ou Motorista */
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                  <button
                    type="button"
                    className={\`btn-compact \${awning.side === 'passenger' ? 'active' : ''}\`}
                    onClick={() => setAwning({ side: 'passenger' })}
                    style={{ fontSize: '10px', padding: '5px 4px', fontWeight: 700 }}
                  >
                    Direita (Passageiro)
                  </button>
                  <button
                    type="button"
                    className={\`btn-compact \${awning.side === 'driver' ? 'active' : ''}\`}
                    onClick={() => setAwning({ side: 'driver' })}
                    style={{ fontSize: '10px', padding: '5px 4px', fontWeight: 700 }}
                  >
                    Esquerda (Motorista)
                  </button>
                </div>`;

const newSideBtns = `                /* 2 Lados para Asa de Morcego: Passageiro (Direita) ou Motorista (Esquerda) */
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  <button
                    type="button"
                    className={\`btn-compact \${awning.side !== 'driver' ? 'active accent-sky' : ''}\`}
                    onClick={() => setAwning({ side: 'passenger' })}
                    style={{
                      fontSize: '10.5px',
                      padding: '7px 4px',
                      fontWeight: 700,
                      boxShadow: awning.side !== 'driver' ? '0 2px 8px rgba(2, 132, 199, 0.4)' : 'none'
                    }}
                    title="Montagem na longarina direita (Lado Passageiro / Calçada). Abre cobrindo a lateral direita e a traseira."
                  >
                    👉 Direita (Passageiro)
                  </button>
                  <button
                    type="button"
                    className={\`btn-compact \${awning.side === 'driver' ? 'active accent-sky' : ''}\`}
                    onClick={() => setAwning({ side: 'driver' })}
                    style={{
                      fontSize: '10.5px',
                      padding: '7px 4px',
                      fontWeight: 700,
                      boxShadow: awning.side === 'driver' ? '0 2px 8px rgba(2, 132, 199, 0.4)' : 'none'
                    }}
                    title="Montagem na longarina esquerda (Lado Motorista / Rua). Abre cobrindo a lateral esquerda e a traseira."
                  >
                    👈 Esquerda (Motorista)
                  </button>
                </div>`;

content = content.replace(oldSideBtns, newSideBtns);
fs.writeFileSync(path, content, 'utf8');
console.log('SidebarAwningSection atualizado com botões de lado aprimorados!');
