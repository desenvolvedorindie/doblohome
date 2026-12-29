import React from 'react';
import { useIsLightTheme } from '../../hooks/useAppTheme';

export type CuttingElementCategory =
  | 'perforated'
  | 'holes'
  | 'exclusion'
  | 'upholstery'
  | 'awning'
  | 'rounding'
  | 'floor_curves';

export const CUTTING_ELEMENT_ITEMS: Array<{
  key: CuttingElementCategory;
  label: string;
  color: string;
}> = [
  { key: 'perforated', label: 'Vazados CNC', color: '#10b981' },
  { key: 'holes', label: 'Furos Passantes', color: '#fbbf24' },
  { key: 'exclusion', label: 'Zonas Exclusão / Recortes', color: '#f43f5e' },
  { key: 'upholstery', label: 'Estofamento / Espuma', color: '#38bdf8' },
  { key: 'awning', label: 'Toldo / Lona', color: '#a855f7' },
  { key: 'rounding', label: 'Arredondamentos', color: '#f97316' },
  { key: 'floor_curves', label: 'Curvas Tico-Tico (Assoalho)', color: '#fb923c' }
];

export const CuttingElementLegend: React.FC<{
  visibleElements: Record<CuttingElementCategory, boolean>;
  onToggleElement: (cat: CuttingElementCategory) => void;
}> = ({ visibleElements, onToggleElement }) => {
  const isLight = useIsLightTheme();
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        flexWrap: 'wrap',
        fontSize: '11px',
        padding: '5px 10px',
        marginBottom: '8px',
        background: isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.72)',
        border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(148, 163, 184, 0.22)',
        borderRadius: '6px'
      }}
    >
      <span style={{ color: isLight ? '#475569' : '#94a3b8', fontWeight: 700 }}>Elementos:</span>
      {CUTTING_ELEMENT_ITEMS.map((item) => (
        <label
          key={item.key}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}
        >
          <input
            type="checkbox"
            checked={visibleElements[item.key]}
            onChange={() => onToggleElement(item.key)}
          />
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: item.color,
              display: 'inline-block'
            }}
          />
          <span>{item.label}</span>
        </label>
      ))}
    </div>
  );
};
