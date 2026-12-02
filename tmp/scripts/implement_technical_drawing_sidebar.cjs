const fs = require('fs');
const path = require('path');

const filePath = path.resolve('src/components/modals/TechnicalDrawingModal.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// Build the sidebar component / markup to insert
const sidebarJSX = `
  const renderSidebarContent = () => (
    <aside
      className="technical-drawing-sidebar"
      style={{
        width: '320px',
        minWidth: '320px',
        maxWidth: '360px',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'rgba(10, 15, 26, 0.96)',
        backdropFilter: 'blur(16px)',
        borderRight: '1px solid rgba(56, 189, 248, 0.22)',
        boxShadow: '8px 0 24px rgba(0, 0, 0, 0.45)',
        overflowY: 'auto',
        padding: '14px 12px',
        gap: '12px',
        boxSizing: 'border-box',
        zIndex: 20
      }}
    >
      {/* 1. Header do Painel */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: '12px', borderBottom: '1px solid rgba(56, 189, 248, 0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.25), rgba(2, 132, 199, 0.1))',
              border: '1.5px solid rgba(56, 189, 248, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              boxShadow: '0 0 10px rgba(56, 189, 248, 0.25)'
            }}
          >
            📐
          </div>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 800, color: '#f8fafc' }}>
              Prancha Técnica CAD
            </div>
            <div style={{ fontSize: '9.5px', color: '#38bdf8', fontWeight: 700 }}>
              NBR 10067 • 1º DIEDRO ISO 128
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleLeft}
          className="ide-activity-collapse-btn open"
          title="Recolher Painel Lateral"
          style={{
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(148, 163, 184, 0.2)',
            color: '#94a3b8',
            cursor: 'pointer',
            padding: '5px 7px',
            borderRadius: '6px'
          }}
        >
          <ChevronsLeftIcon size={14} />
        </button>
      </div>

      {/* 2. Seleção de Folha ABNT */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <span style={{ fontSize: '10px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          📄 Folhas da Prancha (ABNT)
        </span>
        <button
          type="button"
          onClick={() => setActiveSheet('rack')}
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
            padding: '8px 10px',
            borderRadius: '8px',
            border: activeSheet === 'rack' ? '1.5px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.15)',
            background: activeSheet === 'rack' ? 'linear-gradient(135deg, rgba(2, 132, 199, 0.4), rgba(3, 105, 161, 0.6))' : 'rgba(15, 23, 42, 0.6)',
            color: activeSheet === 'rack' ? '#ffffff' : '#94a3b8',
            cursor: 'pointer',
            textAlign: 'left',
            boxShadow: activeSheet === 'rack' ? '0 2px 10px rgba(2, 132, 199, 0.35)' : 'none',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 800, fontSize: '11.5px', color: activeSheet === 'rack' ? '#ffffff' : '#f8fafc' }}>
              🏢 Folha 01: Rack & Bandeja
            </span>
            <span style={{ fontSize: '9px', padding: '1px 5px', borderRadius: '4px', background: 'rgba(56, 189, 248, 0.2)', color: '#38bdf8', fontWeight: 700 }}>
              FOLHA 1/2
            </span>
          </div>
          <span style={{ fontSize: '9.5px', color: activeSheet === 'rack' ? '#bae6fd' : '#64748b', lineHeight: 1.3 }}>
            Isométrica Cotada, Corte A-A, Elevação, Planta Baixa e Trilhos
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSheet('awning')}
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
            padding: '8px 10px',
            borderRadius: '8px',
            border: activeSheet === 'awning' ? '1.5px solid #f59e0b' : '1px solid rgba(148, 163, 184, 0.15)',
            background: activeSheet === 'awning' ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.35), rgba(217, 119, 6, 0.55))' : 'rgba(15, 23, 42, 0.6)',
            color: activeSheet === 'awning' ? '#ffffff' : '#94a3b8',
            cursor: 'pointer',
            textAlign: 'left',
            boxShadow: activeSheet === 'awning' ? '0 2px 10px rgba(245, 158, 11, 0.35)' : 'none',
            transition: 'all 0.15s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 800, fontSize: '11.5px', color: activeSheet === 'awning' ? '#ffffff' : '#f8fafc' }}>
              ⛺ Folha 02: Toldo & Tecido
            </span>
            <span style={{ fontSize: '9px', padding: '1px 5px', borderRadius: '4px', background: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', fontWeight: 700 }}>
              FOLHA 2/2
            </span>
          </div>
          <span style={{ fontSize: '9.5px', color: activeSheet === 'awning' ? '#fde68a' : '#64748b', lineHeight: 1.3 }}>
            Toldo Retrátil 270°, Postes de Solo e Gabarito de Corte da Lona
          </span>
        </button>
      </div>

      {/* 3. Posição da Bandeja (Folha 1) ou Info do Toldo (Folha 2) */}
      {activeSheet === 'rack' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '10px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            🔧 Posição da Bandeja Deslizante
          </span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                padding: '7px 8px',
                borderRadius: '6px',
                border: !drawerOpen ? '1.5px solid #64748b' : '1px solid rgba(148, 163, 184, 0.2)',
                background: !drawerOpen ? 'linear-gradient(135deg, #475569, #334155)' : 'rgba(15, 23, 42, 0.6)',
                color: !drawerOpen ? '#ffffff' : '#94a3b8',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
              title="Exibir na Posição Recolhida / Transporte"
            >
              🔒 Recolhida
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                padding: '7px 8px',
                borderRadius: '6px',
                border: drawerOpen ? '1.5px solid #ea580c' : '1px solid rgba(148, 163, 184, 0.2)',
                background: drawerOpen ? 'linear-gradient(135deg, #ea580c, #c2410c)' : 'rgba(15, 23, 42, 0.6)',
                color: drawerOpen ? '#ffffff' : '#94a3b8',
                fontSize: '11px',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: drawerOpen ? '0 2px 8px rgba(234, 88, 12, 0.45)' : 'none'
              }}
              title="Exibir na Posição Aberta (Uso Solar no Camping)"
            >
              🔓 Aberta ({slideStrokeMm}mm)
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '10px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            ⛺ Configuração do Toldo
          </span>
          <div
            style={{
              padding: '8px 10px',
              borderRadius: '6px',
              background: 'rgba(245, 158, 11, 0.1)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              fontSize: '10.5px',
              color: '#fbbf24',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px'
            }}
          >
            <strong>{isBatwing ? 'Toldo Asa de Morcego 270°' : 'Toldo Traseiro Reto'}</strong>
            <span style={{ color: '#cbd5e1', fontSize: '9.5px' }}>
              {isBatwing
                ? \`Lado: \${awningSideLabel} • R = \${awningDepthMm}mm • \${fabricCut.netAreaM2}m²\`
                : \`Largura: \${awningWidthMm}mm • Profundidade: \${awningDepthMm}mm\`}
            </span>
          </div>
        </div>
      )}

      {/* 4. Estilo / Tema da Prancha */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <span style={{ fontSize: '10px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          🎨 Tema da Prancha
        </span>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
          <button
            type="button"
            onClick={() => setThemeMode('white')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              padding: '7px 8px',
              borderRadius: '6px',
              border: isWhite ? '1.5px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.2)',
              background: isWhite ? '#ffffff' : 'rgba(15, 23, 42, 0.6)',
              color: isWhite ? '#0f172a' : '#94a3b8',
              fontSize: '11px',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: isWhite ? '0 1px 6px rgba(255, 255, 255, 0.3)' : 'none'
            }}
            title="Papel Branco Técnico Padrão NBR 10067"
          >
            📄 Branco
          </button>
          <button
            type="button"
            onClick={() => setThemeMode('blueprint')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px',
              padding: '7px 8px',
              borderRadius: '6px',
              border: !isWhite ? '1.5px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.2)',
              background: !isWhite ? 'linear-gradient(135deg, #0284c7, #0369a1)' : 'rgba(15, 23, 42, 0.6)',
              color: !isWhite ? '#ffffff' : '#94a3b8',
              fontSize: '11px',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: !isWhite ? '0 1px 6px rgba(2, 132, 199, 0.4)' : 'none'
            }}
            title="Blueprint Ciano CAD Noturno"
          >
            🟦 Blueprint
          </button>
        </div>
      </div>

      {/* 5. Zoom & Escala */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '10px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            🔍 Zoom da Prancha
          </span>
          <button
            type="button"
            onClick={() => setZoomScale(1.0)}
            style={{
              fontSize: '9.5px',
              color: '#38bdf8',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 700
            }}
            title="Redefinir Zoom para 100%"
          >
            Reset (100%)
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(2, 6, 23, 0.65)', padding: '3px', borderRadius: '7px', border: '1px solid rgba(56, 189, 248, 0.25)' }}>
          <button
            type="button"
            onClick={() => setZoomScale((z) => Math.max(0.6, +(z - 0.1).toFixed(2)))}
            style={{ flex: 1, padding: '5px', borderRadius: '5px', border: 'none', background: 'transparent', color: '#f8fafc', fontWeight: 800, cursor: 'pointer' }}
            title="Diminuir Zoom"
          >
            −
          </button>
          <span style={{ minWidth: '45px', textAlign: 'center', fontSize: '11px', fontWeight: 800, color: '#38bdf8' }}>
            {Math.round(zoomScale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoomScale((z) => Math.min(1.8, +(z + 0.1).toFixed(2)))}
            style={{ flex: 1, padding: '5px', borderRadius: '5px', border: 'none', background: 'transparent', color: '#f8fafc', fontWeight: 800, cursor: 'pointer' }}
            title="Aumentar Zoom"
          >
            +
          </button>
        </div>
      </div>

      {/* 6. Exportação / PDF */}
      <button
        type="button"
        onClick={handlePrint}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
          color: '#ffffff',
          border: '1.5px solid #34d399',
          borderRadius: '8px',
          padding: '9px 12px',
          fontSize: '11.5px',
          fontWeight: 800,
          cursor: 'pointer',
          boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
          transition: 'all 0.15s ease'
        }}
        title="Imprimir ou Salvar Prancha Técnica em PDF (A3/A4 Paisagem)"
      >
        <span style={{ fontSize: '15px' }}>🖨️</span> Imprimir / PDF
      </button>

      {/* 7. Telemetria e Especificações Técnicas */}
      <div
        style={{
          marginTop: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '7px',
          background: 'rgba(2, 6, 23, 0.7)',
          padding: '10px 12px',
          borderRadius: '8px',
          border: '1px solid rgba(56, 189, 248, 0.18)',
          fontSize: '10.5px'
        }}
      >
        <div style={{ fontWeight: 800, fontSize: '10px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          📊 Dados Técnicos do Projeto
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '3px' }}>
          <span style={{ color: '#94a3b8' }}>Rack de Teto:</span>
          <strong style={{ color: '#f8fafc' }}>1800×{rackWidthMm}×{totalHeightMm}mm</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '3px' }}>
          <span style={{ color: '#94a3b8' }}>Vão Calhas:</span>
          <strong style={{ color: '#38bdf8' }}>{calhaSpanMm} mm</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '3px' }}>
          <span style={{ color: '#94a3b8' }}>Estrutura:</span>
          <strong style={{ color: '#f59e0b', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={materialName}>
            {materialName.split('(')[0].trim()}
          </strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '3px' }}>
          <span style={{ color: '#94a3b8' }}>Placas:</span>
          <strong style={{ color: '#10b981' }}>{panelLengthMm}×{panelWidthMm}mm</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: '#94a3b8' }}>Peso Estimado:</span>
          <strong style={{ color: '#c084fc' }}>~{rackWeightStats.structureWeight || 38} kg</strong>
        </div>
      </div>
    </aside>
  );
`;

// Insert renderSidebarContent function before the return of TechnicalDrawingModal
content = content.replace(
  '  const handlePrint = () => {\n    window.print();\n  };',
  '  const handlePrint = () => {\n    window.print();\n  };\n' + sidebarJSX
);

// Update print styles to hide sidebar and expand desk
content = content.replace(
  `          .technical-drawing-toolbar,
          .technical-drawing-telemetry,`,
  `          .technical-drawing-toolbar,
          .technical-drawing-sidebar,
          .technical-drawing-activity-bar,
          .technical-drawing-telemetry,`
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Sidebar function and print styles added.');
