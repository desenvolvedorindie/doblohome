const fs = require('fs');
const path = require('path');

const filePath = path.resolve('src/components/cutting/CuttingPlanSidePanel.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// Find the section for the tabs
const oldTabsSection = `      {/* ─── 2. ABAS PRINCIPAIS ─── */}
      <div style={{ display: 'flex', gap: '5px', background: 'rgba(15, 23, 42, 0.7)', padding: '4px', borderRadius: '8px', flexWrap: 'wrap' }}>
        <button
          className={\`btn-compact \${activeTab === 'cutting_plan' ? 'active primary' : ''}\`}
          onClick={() => setActiveTab('cutting_plan')}
          style={{ flex: '1 1 80px', fontSize: '10.5px', padding: '6px 4px', fontWeight: 700 }}
        >
          🧩 Otimizador 2D
        </button>

        <button
          className={\`btn-compact \${activeTab === 'wood_pieces' ? 'active primary' : ''}\`}
          onClick={() => setActiveTab('wood_pieces')}
          style={{ flex: '1 1 80px', fontSize: '10.5px', padding: '6px 4px', fontWeight: 700 }}
        >
          🪵 Madeira ({woodOnlyStats.totalPieces})
        </button>

        <button
          className={\`btn-compact \${activeTab === 'upholstery_pieces' ? 'active primary' : ''}\`}
          onClick={() => setActiveTab('upholstery_pieces')}
          style={{ flex: '1 1 80px', fontSize: '10.5px', padding: '6px 4px', fontWeight: 700 }}
        >
          🛏️ Colchão ({upholsteryStats.totalPieces})
        </button>

        <button
          className={\`btn-compact \${activeTab === 'metal_bars' ? 'active primary' : ''}\`}
          onClick={() => setActiveTab('metal_bars')}
          style={{ flex: '1 1 80px', fontSize: '10.5px', padding: '6px 4px', fontWeight: 700 }}
        >
          🔩 Rack ({barStats.totalPieces})
        </button>

        <button
          className={\`btn-compact \${activeTab === 'pvc_pipes' ? 'active primary' : ''}\`}
          onClick={() => setActiveTab('pvc_pipes')}
          style={{
            flex: '1 1 80px',
            fontSize: '10.5px',
            padding: '6px 4px',
            fontWeight: 700,
            opacity: waterTank.enabled ? 1 : 0.65
          }}
          title="Lista de corte dos tubos PVC e conexões hidráulicas da caixa d'água em U"
        >
          💧 Canos PVC {waterTank.enabled ? \`(\${pvcStats.totalPieces})\` : '(Off)'}
        </button>

        <button
          className={\`btn-compact \${activeTab === 'awning_hardware' ? 'active accent-amber' : ''}\`}
          onClick={() => setActiveTab('awning_hardware')}
          style={{
            flex: '1 1 80px',
            fontSize: '10.5px',
            padding: '6px 4px',
            fontWeight: 700,
            opacity: awning.enabled ? 1 : 0.65,
            borderColor: activeTab === 'awning_hardware' ? '#f59e0b' : undefined,
            color: activeTab === 'awning_hardware' ? '#fbbf24' : undefined
          }}
          title="Plano de corte e cálculo separado da ferragem do toldo retrátil overland"
        >
          ⛺ Toldo {awning.enabled ? \`(\${awningStats.totalProfilePieces + awningFabricPiecesCount})\` : '(Off)'}
        </button>

        <button
          className={\`btn-compact \${activeTab === 'cork_pieces' ? 'active accent-amber' : ''}\`}
          onClick={() => setActiveTab('cork_pieces')}
          style={{
            flex: '1 1 80px',
            fontSize: '10.5px',
            padding: '6px 4px',
            fontWeight: 700,
            borderColor: activeTab === 'cork_pieces' ? '#f59e0b' : undefined,
            color: activeTab === 'cork_pieces' ? '#fbbf24' : undefined
          }}
          title="Lista executiva de fitas e filetes de cortiça emborrachada 1mm para assentamento e vedação"
        >
          🪵 Cortiça ({corkStats.totalPieces})
        </button>
      </div>`;

const newTabsSection = `      {/* ─── 2. ABAS PRINCIPAIS (Empilhadas Verticalmente: um abaixo do outro) ─── */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          background: 'rgba(15, 23, 42, 0.7)',
          padding: '5px',
          borderRadius: '8px'
        }}
      >
        <button
          className={\`btn-compact \${activeTab === 'cutting_plan' ? 'active primary' : ''}\`}
          onClick={() => setActiveTab('cutting_plan')}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            padding: '6px 10px',
            fontWeight: 700,
            borderRadius: '6px'
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>🧩</span>
            <span>Otimizador 2D</span>
          </span>
          <span style={{ fontSize: '9.5px', opacity: 0.85, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
            Plano de Chapas
          </span>
        </button>

        <button
          className={\`btn-compact \${activeTab === 'wood_pieces' ? 'active primary' : ''}\`}
          onClick={() => setActiveTab('wood_pieces')}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            padding: '6px 10px',
            fontWeight: 700,
            borderRadius: '6px'
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>🪵</span>
            <span>Madeira ({woodOnlyStats.totalPieces})</span>
          </span>
          <span style={{ fontSize: '9.5px', opacity: 0.9, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
            Módulos / Móveis
          </span>
        </button>

        <button
          className={\`btn-compact \${activeTab === 'upholstery_pieces' ? 'active primary' : ''}\`}
          onClick={() => setActiveTab('upholstery_pieces')}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            padding: '6px 10px',
            fontWeight: 700,
            borderRadius: '6px'
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>🛏️</span>
            <span>Colchão ({upholsteryStats.totalPieces})</span>
          </span>
          <span style={{ fontSize: '9.5px', opacity: 0.9, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
            Espumas D33
          </span>
        </button>

        <button
          className={\`btn-compact \${activeTab === 'metal_bars' ? 'active primary' : ''}\`}
          onClick={() => setActiveTab('metal_bars')}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            padding: '6px 10px',
            fontWeight: 700,
            borderRadius: '6px'
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>🔩</span>
            <span>Rack ({barStats.totalPieces})</span>
          </span>
          <span style={{ fontSize: '9.5px', opacity: 0.9, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
            Perfis Metálicos
          </span>
        </button>

        <button
          className={\`btn-compact \${activeTab === 'pvc_pipes' ? 'active primary' : ''}\`}
          onClick={() => setActiveTab('pvc_pipes')}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            padding: '6px 10px',
            fontWeight: 700,
            borderRadius: '6px',
            opacity: waterTank.enabled ? 1 : 0.65
          }}
          title="Lista de corte dos tubos PVC e conexões hidráulicas da caixa d'água em U"
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>💧</span>
            <span>Canos PVC {waterTank.enabled ? \`(\${pvcStats.totalPieces})\` : '(Off)'}</span>
          </span>
          <span style={{ fontSize: '9.5px', opacity: 0.9, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
            Caixa d'Água U
          </span>
        </button>

        <button
          className={\`btn-compact \${activeTab === 'awning_hardware' ? 'active accent-amber' : ''}\`}
          onClick={() => setActiveTab('awning_hardware')}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            padding: '6px 10px',
            fontWeight: 700,
            borderRadius: '6px',
            opacity: awning.enabled ? 1 : 0.65,
            borderColor: activeTab === 'awning_hardware' ? '#f59e0b' : undefined,
            color: activeTab === 'awning_hardware' ? '#fbbf24' : undefined
          }}
          title="Plano de corte e cálculo separado da ferragem do toldo retrátil overland"
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>⛺</span>
            <span>Toldo {awning.enabled ? \`(\${awningStats.totalProfilePieces + awningFabricPiecesCount})\` : '(Off)'}</span>
          </span>
          <span style={{ fontSize: '9.5px', opacity: 0.9, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
            Overland 270°
          </span>
        </button>

        <button
          className={\`btn-compact \${activeTab === 'cork_pieces' ? 'active accent-amber' : ''}\`}
          onClick={() => setActiveTab('cork_pieces')}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            padding: '6px 10px',
            fontWeight: 700,
            borderRadius: '6px',
            borderColor: activeTab === 'cork_pieces' ? '#f59e0b' : undefined,
            color: activeTab === 'cork_pieces' ? '#fbbf24' : undefined
          }}
          title="Lista executiva de fitas e filetes de cortiça emborrachada 1mm para assentamento e vedação"
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>🪵</span>
            <span>Cortiça ({corkStats.totalPieces})</span>
          </span>
          <span style={{ fontSize: '9.5px', opacity: 0.9, background: 'rgba(0, 0, 0, 0.25)', padding: '1px 6px', borderRadius: '10px' }}>
            Filetes 1mm
          </span>
        </button>
      </div>`;

if (!content.includes(oldTabsSection)) {
  console.error('Could not find oldTabsSection in CuttingPlanSidePanel.tsx');
  process.exit(1);
}

content = content.replace(oldTabsSection, newTabsSection);
fs.writeFileSync(filePath, content, 'utf8');
console.log('Successfully stacked cutting panel tab buttons vertically in CuttingPlanSidePanel.tsx');
