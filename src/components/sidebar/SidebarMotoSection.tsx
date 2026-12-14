import React from 'react';
import { useSolar } from '../../context/SolarContext';
import { isPopMotorcycleItem, isQuadricicloItem } from '../../three/CabinCargoVisualizer';
import { CollapsiblePanel } from '../layout/CollapsiblePanel';

export const SidebarMotoSection: React.FC = () => {
  const {
    cabinCargoItems,
    addCabinCargoItem,
    updateCabinCargoItem,
    removeCabinCargoItem,
  } = useSolar();

  const motoItems = (cabinCargoItems || []).filter((it) => isPopMotorcycleItem(it));
  const quadItems = (cabinCargoItems || []).filter((it) => isQuadricicloItem(it));
  const isMotoEnabled = motoItems.some((it) => it.enabled !== false);
  const isQuadEnabled = quadItems.some((it) => it.enabled !== false);

  const handleToggleMoto = (checked: boolean) => {
    if (checked) {
      // Alterna com o quadriciclo para não sobrepor no mesmo reboque
      quadItems.forEach((it) => removeCabinCargoItem(it.id));
      if (motoItems.length > 0) {
        motoItems.forEach((it) => updateCabinCargoItem(it.id, { enabled: true }));
      } else {
        addCabinCargoItem({
          name: 'Moto Honda Pop 100 / 110i',
          weightKg: 87.0,
          quantity: 1,
          category: 'Moto / Bike',
          zone: 'center_aisle',
          posXMm: 0,
          posZMm: -600,
          posYMm: 930,
          enabled: true,
          notes: 'Abastecida (87 kg) · Reboque Misto (calha central)',
        });
      }
    } else {
      motoItems.forEach((it) => removeCabinCargoItem(it.id));
    }
  };

  const handleToggleQuad = (checked: boolean) => {
    if (checked) {
      // Alterna com a moto para não sobrepor no mesmo reboque
      motoItems.forEach((it) => removeCabinCargoItem(it.id));
      if (quadItems.length > 0) {
        quadItems.forEach((it) => updateCabinCargoItem(it.id, { enabled: true }));
      } else {
        addCabinCargoItem({
          name: 'Quadriciclo (ATV)',
          weightKg: 240.0,
          quantity: 1,
          category: 'Moto / Bike',
          zone: 'center_aisle',
          posXMm: 0,
          posZMm: -600,
          posYMm: 930,
          enabled: true,
          notes: '240 kg · Reboque Misto (pranchas laterais)',
        });
      }
    } else {
      quadItems.forEach((it) => removeCabinCargoItem(it.id));
    }
  };

  return (
    <CollapsiblePanel id="sidebar-moto" title={<span>🛵 MOTO, QUADRICICLO &amp; REBOQUE</span>}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            padding: '8px 10px',
            borderRadius: '8px',
            border: `1px solid ${isMotoEnabled ? 'rgba(249, 115, 22, 0.5)' : 'rgba(148, 163, 184, 0.2)'}`,
            background: isMotoEnabled ? 'rgba(249, 115, 22, 0.12)' : 'rgba(15, 23, 42, 0.55)',
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="checkbox"
              checked={isMotoEnabled}
              onChange={(e) => handleToggleMoto(e.target.checked)}
              style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#f97316' }}
            />
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#f1f5f9' }}>
                Incluir Moto Honda Pop 110i
              </div>
              <div style={{ fontSize: '10.5px', color: '#94a3b8' }}>
                87 kg na calha central do Reboque • 12% no engate + 3D
              </div>
            </div>
          </div>
        </label>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            padding: '8px 10px',
            borderRadius: '8px',
            border: `1px solid ${isQuadEnabled ? 'rgba(16, 185, 129, 0.55)' : 'rgba(148, 163, 184, 0.2)'}`,
            background: isQuadEnabled ? 'rgba(16, 185, 129, 0.12)' : 'rgba(15, 23, 42, 0.55)',
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="checkbox"
              checked={isQuadEnabled}
              onChange={(e) => handleToggleQuad(e.target.checked)}
              style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#10b981' }}
            />
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: '#f1f5f9' }}>
                Incluir Quadriciclo (ATV)
              </div>
              <div style={{ fontSize: '10.5px', color: '#94a3b8' }}>
                240 kg nas pranchas laterais do Reboque • 12% no engate + 3D
              </div>
            </div>
          </div>
        </label>
      </div>
    </CollapsiblePanel>
  );
};
