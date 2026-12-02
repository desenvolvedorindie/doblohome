const fs = require('fs');

const modalPath = 'src/components/modals/TechnicalDrawingModal.tsx';
let content = fs.readFileSync(modalPath, 'utf8');

// ─────────────────────────────────────────────────────────────
// 1. VISTA 1: Perspectiva 3D com espelhamento conforme o lado
// ─────────────────────────────────────────────────────────────
content = content.replace(
  `Quina traseira da Fiat Doblò • Leque 270° cobrindo lateral e traseira • 5 braços radiais`,
  `Quina traseira {isBatwingDriver ? 'esquerda (motorista)' : 'direita (passageiro)'} da Fiat Doblò • Leque 270° • 5 braços radiais`
);

// Wrap Vista 1 awning items in dynamic mirror group
const oldV1Awning = `{/* Rack de Teto Base e Longarina com Calha Base U (1750mm) */}
              <rect x="110" y="152" width="220" height="10" fill="url(#techHatch)" stroke={mainStroke} strokeWidth="1.2" />
              {/* Calha Backbone U Longitudinal */}
              <line x1="140" y1="156" x2="285" y2="156" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />

              {/* Mancal Central do Pivô 270° na Quina Traseira */}
              <circle cx="285" cy="156" r="7" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
              <circle cx="285" cy="156" r="3" fill="#38bdf8" stroke="#0f172a" strokeWidth="1" />

              {/* LONA DO TOLDO EM LEQUE 270° (5 GOMOS RADIAIS) */}
              <polygon
                points="285,156 165,105 95,145 110,225 200,270 365,230"
                fill="url(#fabricHatch)"
                stroke="#0284c7"
                strokeWidth="1.8"
                fillOpacity="0.85"
              />
              {/* Perímetro Externo com Cortes Retos Tensionados entre os Braços */}
              <line x1="165" y1="105" x2="95" y2="145" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
              <line x1="95" y1="145" x2="110" y2="225" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
              <line x1="110" y1="225" x2="200" y2="270" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
              <line x1="200" y1="270" x2="365" y2="230" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />

              {/* 5 Braços Radiais Articulados no Pivô Central */}
              <line x1="285" y1="156" x2="165" y2="105" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
              <line x1="285" y1="156" x2="95" y2="145" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
              <line x1="285" y1="156" x2="110" y2="225" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
              <line x1="285" y1="156" x2="200" y2="270" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
              <line x1="285" y1="156" x2="365" y2="230" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />

              {/* Costuras Radiais entre os Gomos */}
              <line x1="285" y1="156" x2="95" y2="145" stroke="#0284c7" strokeWidth="0.8" strokeDasharray="3,2" />
              <line x1="285" y1="156" x2="110" y2="225" stroke="#0284c7" strokeWidth="0.8" strokeDasharray="3,2" />
              <line x1="285" y1="156" x2="200" y2="270" stroke="#0284c7" strokeWidth="0.8" strokeDasharray="3,2" />

              {/* 3 Postes Telescópicos de Apoio ao Solo (Braços 1, 3 e 5) */}
              <line x1="165" y1="105" x2="165" y2="290" stroke="#10b981" strokeWidth="2.5" />
              <rect x="162" y="225" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
              <ellipse cx="165" cy="290" rx="6" ry="2" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
              <line x1="165" y1="105" x2="135" y2="305" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />

              <line x1="110" y1="225" x2="110" y2="305" stroke="#10b981" strokeWidth="2.5" />
              <rect x="107" y="260" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
              <ellipse cx="110" cy="305" rx="6" ry="2" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
              <line x1="110" y1="225" x2="75" y2="318" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />

              <line x1="365" y1="230" x2="365" y2="305" stroke="#10b981" strokeWidth="2.5" />
              <rect x="362" y="260" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
              <ellipse cx="365" cy="305" rx="6" ry="2" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
              <line x1="365" y1="230" x2="400" y2="318" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />`;

const newV1Awning = `{/* Rack de Teto Base */}
              <rect x="110" y="152" width="220" height="10" fill="url(#techHatch)" stroke={mainStroke} strokeWidth="1.2" />

              {/* Conjunto do Toldo com Espelhamento Dinâmico para Passageiro (+X) vs Motorista (-X) */}
              <g transform={isBatwingDriver ? "translate(440, 0) scale(-1, 1)" : undefined}>
                {/* Calha Backbone U Longitudinal */}
                <line x1="140" y1="156" x2="285" y2="156" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />

                {/* Mancal Central do Pivô 270° na Quina Traseira */}
                <circle cx="285" cy="156" r="7" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
                <circle cx="285" cy="156" r="3" fill="#38bdf8" stroke="#0f172a" strokeWidth="1" />

                {/* LONA DO TOLDO EM LEQUE 270° (5 GOMOS RADIAIS COM CORTES RETOS) */}
                <polygon
                  points="285,156 165,105 95,145 110,225 200,270 365,230"
                  fill="url(#fabricHatch)"
                  stroke="#0284c7"
                  strokeWidth="1.8"
                  fillOpacity="0.85"
                />
                {/* Perímetro Externo com Cortes Retos Tensionados entre os Braços */}
                <line x1="165" y1="105" x2="95" y2="145" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
                <line x1="95" y1="145" x2="110" y2="225" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
                <line x1="110" y1="225" x2="200" y2="270" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
                <line x1="200" y1="270" x2="365" y2="230" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />

                {/* 5 Braços Radiais Articulados no Pivô Central */}
                <line x1="285" y1="156" x2="165" y2="105" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                <line x1="285" y1="156" x2="95" y2="145" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                <line x1="285" y1="156" x2="110" y2="225" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                <line x1="285" y1="156" x2="200" y2="270" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
                <line x1="285" y1="156" x2="365" y2="230" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />

                {/* Costuras Radiais entre os Gomos */}
                <line x1="285" y1="156" x2="95" y2="145" stroke="#0284c7" strokeWidth="0.8" strokeDasharray="3,2" />
                <line x1="285" y1="156" x2="110" y2="225" stroke="#0284c7" strokeWidth="0.8" strokeDasharray="3,2" />
                <line x1="285" y1="156" x2="200" y2="270" stroke="#0284c7" strokeWidth="0.8" strokeDasharray="3,2" />

                {/* 3 Postes Telescópicos de Apoio ao Solo (Braços 1, 3 e 5) */}
                <line x1="165" y1="105" x2="165" y2="290" stroke="#10b981" strokeWidth="2.5" />
                <rect x="162" y="225" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
                <ellipse cx="165" cy="290" rx="6" ry="2" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
                <line x1="165" y1="105" x2="135" y2="305" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />

                <line x1="110" y1="225" x2="110" y2="305" stroke="#10b981" strokeWidth="2.5" />
                <rect x="107" y="260" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
                <ellipse cx="110" cy="305" rx="6" ry="2" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
                <line x1="110" y1="225" x2="75" y2="318" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />

                <line x1="365" y1="230" x2="365" y2="305" stroke="#10b981" strokeWidth="2.5" />
                <rect x="362" y="260" width="6" height="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
                <ellipse cx="365" cy="305" rx="6" ry="2" fill="#64748b" stroke={mainStroke} strokeWidth="1" />
                <line x1="365" y1="230" x2="400" y2="318" stroke="#f97316" strokeWidth="1" strokeDasharray="3,2" />
              </g>`;

content = content.replace(oldV1Awning, newV1Awning);

// ─────────────────────────────────────────────────────────────
// 2. VISTA 2: Planta Baixa com Espelhamento Dinâmico
// ─────────────────────────────────────────────────────────────
content = content.replace(
  `Pivô central CNC na quina • 5 Braços radiais articulados • Cobertura: {fabricCut.netAreaM2} m²`,
  `Pivô central na quina {isBatwingDriver ? 'esquerda (motorista)' : 'direita (passageiro)'} • 5 Braços radiais • {fabricCut.netAreaM2} m²`
);

const oldV2Awning = `{/* Calha Backbone U Longitudinal no Rack */}
              <rect x="227" y="65" width="8" height="165" fill="#38bdf8" stroke={mainStroke} strokeWidth="1.2" />
              <rect x="223" y="75" width="6" height="10" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />
              <rect x="223" y="140" width="6" height="10" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />
              <rect x="223" y="210" width="6" height="10" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />

              {/* Superfície da Lona Aberta (Leque Multifacetado 270° com Cortes 100% Retos) */}
              <polygon
                points="231,225 231,80 97,169 128,327 286,359 376,225"
                fill="url(#fabricHatch)"
                stroke="#0284c7"
                strokeWidth="2"
              />
              {/* Costuras Radiais entre os 5 Braços */}
              <line x1="231" y1="225" x2="97" y2="169" stroke="#0284c7" strokeWidth="1" strokeDasharray="4,3" />
              <line x1="231" y1="225" x2="128" y2="327" stroke="#0284c7" strokeWidth="1" strokeDasharray="4,3" />
              <line x1="231" y1="225" x2="286" y2="359" stroke="#0284c7" strokeWidth="1" strokeDasharray="4,3" />
              {/* Perímetro Externo Retilíneo entre os Terminais dos Braços */}
              <line x1="231" y1="80" x2="97" y2="169" stroke="#0284c7" strokeWidth="2" />
              <line x1="97" y1="169" x2="128" y2="327" stroke="#0284c7" strokeWidth="2" />
              <line x1="128" y1="327" x2="286" y2="359" stroke="#0284c7" strokeWidth="2" />
              <line x1="286" y1="359" x2="376" y2="225" stroke="#0284c7" strokeWidth="2" />

              {/* 5 Braços Radiais no Top View */}
              <line x1="231" y1="225" x2="231" y2="80" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="231" y1="225" x2="97" y2="169" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="231" y1="225" x2="128" y2="327" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="231" y1="225" x2="286" y2="359" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="231" y1="225" x2="376" y2="225" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />

              {/* Pivô Central CNC na Quina Traseira */}
              <circle cx="231" cy="225" r="7" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
              <circle cx="231" cy="225" r="3" fill="#38bdf8" stroke="#0f172a" strokeWidth="1" />

              {/* Ilhoses de Fixação nos Terminais dos 5 Braços */}
              <circle cx="231" cy="84" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
              <circle cx="102" cy="172" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
              <circle cx="131" cy="323" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
              <circle cx="283" cy="354" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
              <circle cx="372" cy="225" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />`;

const newV2Awning = `{/* Conjunto do Toldo em Planta Baixa com Espelhamento Dinâmico para Passageiro vs Motorista */}
              <g transform={!isBatwingDriver ? "translate(560, 0) scale(-1, 1)" : undefined}>
                {/* Calha Backbone U Longitudinal no Rack */}
                <rect x="227" y="65" width="8" height="165" fill="#38bdf8" stroke={mainStroke} strokeWidth="1.2" />
                <rect x="223" y="75" width="6" height="10" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />
                <rect x="223" y="140" width="6" height="10" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />
                <rect x="223" y="210" width="6" height="10" fill="#38bdf8" stroke={mainStroke} strokeWidth="0.8" />

                {/* Superfície da Lona Aberta (Leque Multifacetado 270° com Cortes 100% Retos) */}
                <polygon
                  points="231,225 231,80 97,169 128,327 286,359 376,225"
                  fill="url(#fabricHatch)"
                  stroke="#0284c7"
                  strokeWidth="2"
                />
                {/* Costuras Radiais entre os 5 Braços */}
                <line x1="231" y1="225" x2="97" y2="169" stroke="#0284c7" strokeWidth="1" strokeDasharray="4,3" />
                <line x1="231" y1="225" x2="128" y2="327" stroke="#0284c7" strokeWidth="1" strokeDasharray="4,3" />
                <line x1="231" y1="225" x2="286" y2="359" stroke="#0284c7" strokeWidth="1" strokeDasharray="4,3" />
                {/* Perímetro Externo Retilíneo entre os Terminais dos Braços */}
                <line x1="231" y1="80" x2="97" y2="169" stroke="#0284c7" strokeWidth="2" />
                <line x1="97" y1="169" x2="128" y2="327" stroke="#0284c7" strokeWidth="2" />
                <line x1="128" y1="327" x2="286" y2="359" stroke="#0284c7" strokeWidth="2" />
                <line x1="286" y1="359" x2="376" y2="225" stroke="#0284c7" strokeWidth="2" />

                {/* 5 Braços Radiais no Top View */}
                <line x1="231" y1="225" x2="231" y2="80" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
                <line x1="231" y1="225" x2="97" y2="169" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
                <line x1="231" y1="225" x2="128" y2="327" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
                <line x1="231" y1="225" x2="286" y2="359" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
                <line x1="231" y1="225" x2="376" y2="225" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />

                {/* Pivô Central CNC na Quina Traseira */}
                <circle cx="231" cy="225" r="7" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
                <circle cx="231" cy="225" r="3" fill="#38bdf8" stroke="#0f172a" strokeWidth="1" />

                {/* Ilhoses de Fixação nos Terminais dos 5 Braços */}
                <circle cx="231" cy="84" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
                <circle cx="102" cy="172" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
                <circle cx="131" cy="323" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
                <circle cx="283" cy="354" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
                <circle cx="372" cy="225" r="3" fill="#fbbf24" stroke="#0f172a" strokeWidth="0.8" />
              </g>`;

content = content.replace(oldV2Awning, newV2Awning);

// ─────────────────────────────────────────────────────────────
// 3. CARIMBO OFICIAL: ATUALIZAR TÍTULO E MECANISMO COM O LADO ESCOLHIDO
// ─────────────────────────────────────────────────────────────
content = content.replace(
  `DOBLÒ OVERLAND — TOLDO ASA DE MORCEGO 270°\n              </text>`,
  `DOBLÒ OVERLAND — TOLDO ASA DE MORCEGO 270° ({isBatwingDriver ? 'ESQUERDA / MOTORISTA' : 'DIREITA / PASSAGEIRO'})\n              </text>`
);

content = content.replace(
  `Pivô Central CNC 270° com Eixo Inox Ø16mm + 5 Braços`,
  `Pivô Central 270° na Quina {isBatwingDriver ? 'Esquerda (Motorista)' : 'Direita (Passageiro)'} + 5 Braços`
);

content = content.replace(
  `<text x="14" y="214" fontSize="8.5" fontWeight="800" fill={textColor}>\n                8× Ilhoses Latão Ø12mm + 3 Postes\n              </text>`,
  `<text x="14" y="214" fontSize="8" fontWeight="800" fill={textColor}>\n                {awningSideLabel} • 8× Ilhoses Latão Ø12mm\n              </text>`
);

fs.writeFileSync(modalPath, content, 'utf8');
console.log('Espelhamento dinâmico e carimbo aplicados com sucesso no TechnicalDrawingModal!');
