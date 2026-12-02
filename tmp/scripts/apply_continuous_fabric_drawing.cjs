const fs = require('fs');
const path = require('path');

const targetFile = path.resolve('src/components/modals/TechnicalDrawingModal.tsx');
let content = fs.readFileSync(targetFile, 'utf-8');

const searchTarget = `              {/* Reforço em Cunha / Vértice do Pivô em PVC Náutico 650g/m² */}
              <polygon points="125,35 105,70 145,70" fill="url(#cornerPvcHatch)" stroke="#ef4444" strokeWidth="1" />
              <text x="125" y="30" fontSize="7.5" fontWeight="800" fill="#ef4444" textAnchor="middle">Reforço PVC Pivô</text>

              {/* Molde do Gomo com Cortes 100% Retos (Alfaiataria Industrial Retilínea) */}
              <polygon
                points="125,35 45,185 205,185"
                stroke={textColor}
                strokeWidth="2"
                fill="url(#fabricHatch)"
              />
              {/* Linhas Tracejadas de Costura Francesa (30mm) e Bainha Dupla Reta (40mm) */}
              <line x1="125" y1="50" x2="57" y2="178" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" />
              <line x1="125" y1="50" x2="193" y2="178" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" />
              <line x1="57" y1="178" x2="193" y2="178" stroke="#ea580c" strokeWidth="1.2" strokeDasharray="3,2" />

              {/* Cotas do Gomo */}
              <text x="45" y="115" fontSize="7.5" fontWeight="800" fill="#f59e0b" transform="rotate(-62 45 115)">
                Sobreposição 30mm
              </text>
              <text x="175" y="95" fontSize="7.5" fontWeight="800" fill="#f59e0b" transform="rotate(62 175 95)">
                Sobreposição 30mm
              </text>
              <rect x="30" y="196" width="190" height="14" rx="2" fill={paperBg} />
              <text x="125" y="206" fontSize="7.5" fontWeight="800" fill="#ea580c" textAnchor="middle">
                Bainha Dupla 40mm (Corte Reto: {fabricCut.cutWidthMm}mm)
              </text>

              {/* Ilhoses de Latão nos Cantos */}
              <circle cx="52" cy="180" r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
              <circle cx="198" cy="180" r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />

              {/* Badge com Especificação do Gomo */}
              <rect x="60" y="106" width="130" height="28" rx="4" fill={paperBg} stroke={dimColor} strokeWidth="1.2" />
              <text x="125" y="118" fontSize="8.5" fontWeight="900" fill={dimColor} textAnchor="middle">
                {isContinuous ? 'LONA CONTÍNUA (1 PEÇA)' : '× 5 GOMOS IGUAIS'}
              </text>
              <text x="125" y="129" fontSize="7.5" fontWeight="700" fill={textColor} textAnchor="middle">
                R={fabricCut.finishedLengthMm}mm (Bruto: {fabricCut.cutLengthMm}mm)
              </text>`;

const replacement = `              {isContinuous ? (
                /* ─── CORTE INTEIRO MONOBLOCO CONTÍNUO 270° COM MARCAÇÃO DOS 5 GOMOS / PASSADEIRAS ─── */
                <g id="continuous-fabric-cutting-pattern">
                  {/* Reforço de Vértice / Mancal do Pivô em PVC Náutico 650g/m² (Setor Ø300mm R=150mm) */}
                  <polygon
                    points="145,112 145,94 128,103 133,123 153,127 163,112"
                    fill="url(#cornerPvcHatch)"
                    stroke="#ef4444"
                    strokeWidth="1.2"
                  />
                  <text x="175" y="98" fontSize="7" fontWeight="800" fill="#ef4444">
                    Reforço PVC Pivô Ø300mm
                  </text>

                  {/* Lona Externa Monobloco 270° (Corte Bruto c/ Bainha 40mm) */}
                  <polygon
                    points="145,112 145,36 75,83 91,166 174,182 221,112"
                    stroke={textColor}
                    strokeWidth="2"
                    fill="url(#fabricHatch)"
                  />

                  {/* Linha Tracejada de Bainha Perimetral Dupla 40mm (Acabado R=1700mm) */}
                  <polygon
                    points="145,112 145,40 79,85 94,163 172,178 217,112"
                    stroke="#ea580c"
                    strokeWidth="1.1"
                    strokeDasharray="3,2"
                    fill="none"
                  />

                  {/* 5 Linhas Radiais de Marcação dos Gomos / Pesponto das Fitas Passadeiras dos Braços */}
                  <line x1="145" y1="112" x2="145" y2="36" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4,2.5" />
                  <line x1="145" y1="112" x2="75" y2="83" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4,2.5" />
                  <line x1="145" y1="112" x2="91" y2="166" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4,2.5" />
                  <line x1="145" y1="112" x2="174" y2="182" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4,2.5" />
                  <line x1="145" y1="112" x2="221" y2="112" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4,2.5" />

                  {/* Numeração e Guias das Passadeiras (Gomos 1 a 4 / Braços 1 a 5) */}
                  <text x="148" y="55" fontSize="6.8" fontWeight="800" fill="#f59e0b">Passadeira #1</text>
                  <text x="68" y="75" fontSize="6.8" fontWeight="800" fill="#f59e0b" textAnchor="end">Passadeira #2</text>
                  <text x="75" y="155" fontSize="6.8" fontWeight="800" fill="#f59e0b" textAnchor="end">Passadeira #3</text>
                  <text x="155" y="194" fontSize="6.8" fontWeight="800" fill="#f59e0b">Passadeira #4</text>
                  <text x="228" y="115" fontSize="6.8" fontWeight="800" fill="#f59e0b">Passadeira #5</text>

                  {/* Arco e Cota do Ângulo Total de 270° */}
                  <path
                    d="M 170 112 A 25 25 0 1 1 145 87"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="1.2"
                    strokeDasharray="2,2"
                  />
                  <text x="180" y="80" fontSize="7.5" fontWeight="900" fill="#10b981">
                    270° Inteiriço
                  </text>

                  {/* Ilhoses de Fixação Ø12mm e Reforços de Canto nos Terminais dos 5 Braços */}
                  <circle cx="145" cy="40" r="3.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
                  <circle cx="79" cy="85" r="3.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
                  <circle cx="94" cy="163" r="3.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
                  <circle cx="172" cy="178" r="3.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
                  <circle cx="217" cy="112" r="3.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />

                  {/* Badge Explicativo Central */}
                  <rect x="0" y="25" width="135" height="28" rx="3" fill={paperBg} stroke={dimColor} strokeWidth="1.1" />
                  <text x="5" y="36" fontSize="7.2" fontWeight="800" fill={dimColor}>
                    CORTE MONOBLOCO 1 PEÇA
                  </text>
                  <text x="5" y="47" fontSize="6.5" fontWeight="700" fill={textColor}>
                    R={fabricCut.finishedLengthMm}mm • Sem costura de gomos
                  </text>

                  <rect x="185" y="130" width="130" height="28" rx="3" fill={paperBg} stroke="#ea580c" strokeWidth="1.1" />
                  <text x="190" y="141" fontSize="7" fontWeight="800" fill="#ea580c">
                    MARCAÇÃO DOS GOMOS
                  </text>
                  <text x="190" y="152" fontSize="6.5" fontWeight="600" fill={textColor}>
                    Linhas guia p/ costura das fitas
                  </text>

                  {/* Legenda de Bainha */}
                  <text x="125" y="204" fontSize="7.5" fontWeight="800" fill="#ea580c" textAnchor="middle">
                    Bainha Perimetral Dupla 40mm (Corte Bruto R = {fabricCut.cutLengthMm} mm)
                  </text>
                </g>
              ) : (
                /* ─── CORTE SEGMENTADO EM 5 GOMOS TRAPEZOIDAIS SEPARADOS ─── */
                <g id="segmented-fabric-cutting-pattern">
                  {/* Reforço em Cunha / Vértice do Pivô em PVC Náutico 650g/m² */}
                  <polygon points="125,35 105,70 145,70" fill="url(#cornerPvcHatch)" stroke="#ef4444" strokeWidth="1" />
                  <text x="125" y="30" fontSize="7.5" fontWeight="800" fill="#ef4444" textAnchor="middle">Reforço PVC Pivô</text>

                  {/* Molde do Gomo com Cortes 100% Retos (Alfaiataria Industrial Retilínea) */}
                  <polygon
                    points="125,35 45,185 205,185"
                    stroke={textColor}
                    strokeWidth="2"
                    fill="url(#fabricHatch)"
                  />
                  {/* Linhas Tracejadas de Costura Francesa (30mm) e Bainha Dupla Reta (40mm) */}
                  <line x1="125" y1="50" x2="57" y2="178" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" />
                  <line x1="125" y1="50" x2="193" y2="178" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4,3" />
                  <line x1="57" y1="178" x2="193" y2="178" stroke="#ea580c" strokeWidth="1.2" strokeDasharray="3,2" />

                  {/* Cotas do Gomo */}
                  <text x="45" y="115" fontSize="7.5" fontWeight="800" fill="#f59e0b" transform="rotate(-62 45 115)">
                    Sobreposição 30mm
                  </text>
                  <text x="175" y="95" fontSize="7.5" fontWeight="800" fill="#f59e0b" transform="rotate(62 175 95)">
                    Sobreposição 30mm
                  </text>
                  <rect x="30" y="196" width="190" height="14" rx="2" fill={paperBg} />
                  <text x="125" y="206" fontSize="7.5" fontWeight="800" fill="#ea580c" textAnchor="middle">
                    Bainha Dupla 40mm (Corte Reto: {fabricCut.cutWidthMm}mm)
                  </text>

                  {/* Ilhoses de Latão nos Cantos */}
                  <circle cx="52" cy="180" r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
                  <circle cx="198" cy="180" r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />

                  {/* Badge com Especificação do Gomo */}
                  <rect x="60" y="106" width="130" height="28" rx="4" fill={paperBg} stroke={dimColor} strokeWidth="1.2" />
                  <text x="125" y="118" fontSize="8.5" fontWeight="900" fill={dimColor} textAnchor="middle">
                    × 5 GOMOS IGUAIS
                  </text>
                  <text x="125" y="129" fontSize="7.5" fontWeight="700" fill={textColor} textAnchor="middle">
                    R={fabricCut.finishedLengthMm}mm (Bruto: {fabricCut.cutLengthMm}mm)
                  </text>
                </g>
              )}`;

if (!content.includes(searchTarget)) {
  console.error('Target not found!');
  process.exit(1);
}

content = content.replace(searchTarget, replacement);
fs.writeFileSync(targetFile, content, 'utf-8');
console.log('Successfully updated TechnicalDrawingModal.tsx with continuous fabric pattern and gomos markings!');
