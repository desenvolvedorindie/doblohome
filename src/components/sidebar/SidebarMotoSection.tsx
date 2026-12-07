import React from 'react';
import { useSolar } from '../../context/SolarContext';
import { isPopMotorcycleItem } from '../../three/CabinCargoVisualizer';

export const SidebarMotoSection: React.FC = () => {
  const {
    cabinCargoItems,
    addCabinCargoItem,
    updateCabinCargoItem,
    removeCabinCargoItem,
  } = useSolar();

  const motoItems = (cabinCargoItems || []).filter((it) => isPopMotorcycleItem(it));
  const isMotoEnabled = motoItems.some((it) => it.enabled !== false);

  const handleToggleMoto = (checked: boolean) => {
    if (checked) {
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
          notes: 'Abastecida (87 kg) · Reboque / Transporte',
        });
      }
    } else {
      motoItems.forEach((it) => removeCabinCargoItem(it.id));
    }
  };

  return (
    <div className="panel-section">
      <div className="section-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>🛵 MOTO & REBOQUE</span>
      </div>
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
              87 kg no Reboque • 12% no engate/guincho + 3D
            </div>
          </div>
        </div>
      </label>
    </div>
  );
};
