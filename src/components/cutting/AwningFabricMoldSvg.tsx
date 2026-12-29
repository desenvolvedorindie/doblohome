import React from 'react';
import type { AwningHardwareStats } from '../../utils/awningHardwareUtils';

interface AwningFabricMoldSvgProps {
  fabricCut: AwningHardwareStats['fabricCut'];
}

export const AwningFabricMoldSvg: React.FC<AwningFabricMoldSvgProps> = ({ fabricCut }) => (
  <div
    style={{
      background:
        'radial-gradient(ellipse at center, rgba(30, 41, 59, 0.95) 0%, rgba(15, 23, 42, 0.98) 100%)',
      border: '1px solid rgba(245, 158, 11, 0.4)',
      borderRadius: '8px',
      padding: '10px 12px',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      marginTop: '4px'
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <span style={{ fontSize: '16px' }}>📐</span>
        <strong style={{ fontSize: '11px', color: '#fbbf24' }}>
          Desenho Técnico do Padrão de Corte da Lona (
          {fabricCut.patternType === 'continuous'
            ? 'Monobloco 270° em Peça Única'
            : fabricCut.patternType === 'batwing_sectors'
              ? `Gomo Trapezoidal ${fabricCut.sectorAngleDeg ?? 67}°`
              : 'Painel Retangular Reto'}
          )
        </strong>
      </div>
      <span style={{ fontSize: '9.5px', color: '#94a3b8' }}>
        {fabricCut.patternType === 'continuous'
          ? '5 Braços Radiais • 4 Setores Unidos • Zero Emendas no Corpo'
          : fabricCut.patternType === 'batwing_sectors'
            ? `${fabricCut.sectorCount ?? 4} Gomos Avulsos Borda-a-Borda c/ Costura ${fabricCut.seamAllowanceMm ?? 30}mm`
            : 'Corte Retilíneo c/ Bainha 40mm'}
      </span>
    </div>

    <div
      style={{
        width: '100%',
        minHeight: '220px',
        background: '#090d16',
        borderRadius: '6px',
        border: '1px solid rgba(148, 163, 184, 0.2)',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '8px',
        position: 'relative'
      }}
    >
      {fabricCut.patternType === 'continuous' ? (
        <svg viewBox="0 0 540 260" style={{ width: '100%', height: 'auto', maxHeight: '250px' }}>
          <defs>
            <pattern id="awningGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255, 255, 255, 0.03)" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="540" height="260" fill="url(#awningGrid)" />
          <rect
            x="70"
            y="15"
            width="400"
            height="230"
            fill="none"
            stroke="rgba(245, 158, 11, 0.25)"
            strokeWidth="1"
            strokeDasharray="5,4"
            rx="4"
          />
          <text x="75" y="28" fill="#64748b" fontSize="8" fontWeight="700">
            Área Bruta de Enfestamento: {fabricCut.cutWidthMm} × {fabricCut.cutLengthMm} mm
          </text>
          <polygon
            points="285,130 285,30 192,68 185,168 250,225 385,130"
            fill="rgba(245, 158, 11, 0.18)"
            stroke="#f59e0b"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="285,130 285,34 195,71 189,165 249,220 380,130"
            fill="none"
            stroke="#ea580c"
            strokeWidth="1.2"
            strokeDasharray="4,2.5"
          />
          <line x1="285" y1="130" x2="285" y2="30" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5,3" />
          <line x1="285" y1="130" x2="192" y2="68" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5,3" />
          <line x1="285" y1="130" x2="185" y2="168" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5,3" />
          <line x1="285" y1="130" x2="250" y2="225" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5,3" />
          <line x1="285" y1="130" x2="385" y2="130" stroke="#fbbf24" strokeWidth="2" strokeDasharray="5,3" />
          <circle cx="285" cy="30" r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="192" cy="68" r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="185" cy="168" r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="250" cy="225" r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="385" cy="130" r="4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="285" cy="130" r="14" fill="rgba(239, 68, 68, 0.45)" stroke="#ef4444" strokeWidth="1.5" />
          <circle cx="285" cy="130" r="3" fill="#ffffff" />
          <text x="295" y="118" fill="#ef4444" fontSize="7.5" fontWeight="800">
            Pivô Central Ø300mm
          </text>
          <text x="235" y="65" fill="#fef08a" fontSize="8.5" fontWeight="800" textAnchor="middle">
            Gomo #1 (67.5°)
          </text>
          <text x="180" y="115" fill="#fef08a" fontSize="8.5" fontWeight="800" textAnchor="middle">
            Gomo #2 (67.5°)
          </text>
          <text x="208" y="188" fill="#fef08a" fontSize="8.5" fontWeight="800" textAnchor="middle">
            Gomo #3 (67.5°)
          </text>
          <text x="315" y="195" fill="#fef08a" fontSize="8.5" fontWeight="800" textAnchor="middle">
            Gomo #4 (67.5°)
          </text>
          <text x="290" y="45" fill="#fbbf24" fontSize="7.5" fontWeight="700">
            Passadeira #1 (Longitudinal)
          </text>
          <text x="140" y="65" fill="#fbbf24" fontSize="7.5" fontWeight="700" textAnchor="end">
            Passadeira #2
          </text>
          <text x="135" y="172" fill="#fbbf24" fontSize="7.5" fontWeight="700" textAnchor="end">
            Passadeira #3 (Central Solo)
          </text>
          <text x="250" y="240" fill="#fbbf24" fontSize="7.5" fontWeight="700" textAnchor="middle">
            Passadeira #4
          </text>
          <text x="395" y="133" fill="#fbbf24" fontSize="7.5" fontWeight="700">
            Passadeira #5 (Traseira)
          </text>
          <path d="M 320 130 A 35 35 0 1 1 285 95" fill="none" stroke="#10b981" strokeWidth="1.5" strokeDasharray="3,2" />
          <text x="330" y="98" fill="#10b981" fontSize="8.5" fontWeight="800">
            Arco 270° Inteiriço
          </text>
          <rect x="180" y="2" width="220" height="18" rx="4" fill="rgba(2, 132, 199, 0.35)" stroke="#38bdf8" strokeWidth="1" />
          <text x="290" y="14" fill="#ffffff" fontSize="8.5" fontWeight="800" textAnchor="middle">
            TOLDO INTEIRO 270° MONOBLOCO (1 PEÇA CONTÍNUA)
          </text>
        </svg>
      ) : fabricCut.patternType === 'batwing_sectors' ? (
        <svg viewBox="0 0 540 240" style={{ width: '100%', height: 'auto', maxHeight: '230px' }}>
          <rect width="540" height="240" fill="#090d16" />
          <polygon points="270,30 170,210 370,210" fill="rgba(245, 158, 11, 0.2)" stroke="#f59e0b" strokeWidth="2" />
          <line x1="270" y1="45" x2="185" y2="202" stroke="#ea580c" strokeWidth="1.2" strokeDasharray="4,2.5" />
          <line x1="270" y1="45" x2="355" y2="202" stroke="#ea580c" strokeWidth="1.2" strokeDasharray="4,2.5" />
          <line x1="185" y1="202" x2="355" y2="202" stroke="#ea580c" strokeWidth="1.2" strokeDasharray="4,2.5" />
          <circle cx="270" cy="30" r="10" fill="rgba(239, 68, 68, 0.45)" stroke="#ef4444" strokeWidth="1.2" />
          <text x="270" y="125" fill="#fef08a" fontSize="10" fontWeight="800" textAnchor="middle">
            Molde de 1 Gomo Radial ({fabricCut.sectorAngleDeg ?? 67}°) • Cortar {fabricCut.sectorCount ?? 4} peças
          </text>
          <text x="270" y="145" fill="#38bdf8" fontSize="8.5" textAnchor="middle">
            Base: {fabricCut.finishedWidthMm}mm • Pivô: {fabricCut.innerChordMm ?? 9}mm • Lado:{' '}
            {fabricCut.radialEdgeMm ?? fabricCut.finishedLengthMm}mm
          </text>
          <text x="270" y="162" fill="#94a3b8" fontSize="8" textAnchor="middle">
            Fixação borda-a-borda em tubos Ø{(fabricCut.armRadiusMm ?? 12) * 2}mm (degrau{' '}
            {fabricCut.armPitchYMm ?? 26}mm no pivô)
          </text>
        </svg>
      ) : (
        <svg viewBox="0 0 540 240" style={{ width: '100%', height: 'auto', maxHeight: '230px' }}>
          <rect width="540" height="240" fill="#090d16" />
          <rect
            x="80"
            y="40"
            width="380"
            height="160"
            fill="rgba(56, 189, 248, 0.2)"
            stroke="#38bdf8"
            strokeWidth="2"
            rx="4"
          />
          <rect
            x="90"
            y="50"
            width="360"
            height="140"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="1.2"
            strokeDasharray="4,2.5"
            rx="3"
          />
          <text x="270" y="115" fill="#f8fafc" fontSize="11" fontWeight="800" textAnchor="middle">
            Painel Retangular Único ({fabricCut.cutWidthMm} × {fabricCut.cutLengthMm} mm)
          </text>
          <text x="270" y="135" fill="#f59e0b" fontSize="9" textAnchor="middle">
            Bainha Perimetral Dupla 40mm
          </text>
        </svg>
      )}
    </div>
  </div>
);
