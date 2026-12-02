const fs = require('fs');
const path = require('path');

const filePath = path.resolve('src/components/modals/TechnicalDrawingModal.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// Find the paper wrapper start
const paperStartMarker = '{/* ── Folha Técnica SVG (Prancha de Engenharia) ── */}';
const paperStartIndex = content.indexOf(paperStartMarker);

// Find the paper wrapper end (right before {/* ── Barra de Telemetria)
const telemetryMarker = '{/* ── Barra de Telemetria e Especificações Técnicas (Rodapé da Prancha) ── */}';
const paperEndIndex = content.indexOf(telemetryMarker);

if (paperStartIndex === -1 || paperEndIndex === -1) {
  console.error('Could not find paperStartMarker or telemetryMarker');
  process.exit(1);
}

const paperSvgBlock = content.slice(paperStartIndex, paperEndIndex).trim();

// Create renderPaperSvg function
const renderPaperSvgCode = `
  const renderPaperSvg = () => (
    ${paperSvgBlock}
  );
`;

// Replace the paperSvgBlock with {renderPaperSvg()} in the original position
content = content.slice(0, paperStartIndex) + '{renderPaperSvg()}\n\n      ' + content.slice(paperEndIndex);

// Insert renderPaperSvgCode before the return statement of TechnicalDrawingModal
const returnStatement = '  return (\n    <div\n      className="technical-drawing-desk"';
const returnIndex = content.indexOf(returnStatement);

if (returnIndex === -1) {
  console.error('Could not find returnStatement');
  process.exit(1);
}

content = content.slice(0, returnIndex) + renderPaperSvgCode + '\n' + content.slice(returnIndex);

// Now wrap workspace return before the modal return:
const workspaceReturnBlock = `  if (isWorkspace) {
    return (
      <div
        className="technical-drawing-workspace"
        style={{
          display: 'flex',
          flexDirection: 'row',
          width: '100%',
          height: '100%',
          overflow: 'hidden',
          background: '#070b14',
          position: 'relative'
        }}
      >
        <style>{\`
          @media print {
            body {
              background: #ffffff !important;
              margin: 0 !important;
              padding: 0 !important;
            }
            .technical-drawing-sidebar,
            .technical-drawing-activity-bar,
            .ide-header,
            .ide-workspace-switcher,
            .ide-status-bar,
            .workspace-switcher-bar {
              display: none !important;
            }
            .technical-drawing-workspace {
              background: none !important;
              padding: 0 !important;
              margin: 0 !important;
              height: auto !important;
              min-height: auto !important;
              overflow: visible !important;
            }
            .technical-drawing-desk {
              background: none !important;
              padding: 0 !important;
              margin: 0 !important;
              height: auto !important;
              min-height: auto !important;
              overflow: visible !important;
              width: 100% !important;
            }
            .technical-drawing-paper {
              box-shadow: none !important;
              border: none !important;
              max-width: 100% !important;
              width: 100% !important;
              border-radius: 0 !important;
              margin: 0 !important;
              padding: 0 !important;
            }
          }
          .technical-drawing-desk::-webkit-scrollbar,
          .technical-drawing-sidebar::-webkit-scrollbar {
            width: 8px;
            height: 8px;
          }
          .technical-drawing-desk::-webkit-scrollbar-track,
          .technical-drawing-sidebar::-webkit-scrollbar-track {
            background: rgba(15, 23, 42, 0.6);
          }
          .technical-drawing-desk::-webkit-scrollbar-thumb,
          .technical-drawing-sidebar::-webkit-scrollbar-thumb {
            background: rgba(56, 189, 248, 0.35);
            border-radius: 4px;
          }
          .technical-drawing-desk::-webkit-scrollbar-thumb:hover,
          .technical-drawing-sidebar::-webkit-scrollbar-thumb:hover {
            background: rgba(56, 189, 248, 0.65);
          }
        \`}</style>

        {/* ── Painel Lateral Esquerdo da Prancha ── */}
        {leftVisible ? (
          renderSidebarContent()
        ) : (
          <div
            className="technical-drawing-activity-bar"
            style={{
              width: '42px',
              minWidth: '42px',
              height: '100%',
              background: 'rgba(10, 15, 26, 0.96)',
              borderRight: '1px solid rgba(56, 189, 248, 0.22)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '12px 0',
              gap: '14px',
              zIndex: 20
            }}
          >
            <button
              type="button"
              onClick={toggleLeft}
              className="ide-activity-collapse-btn"
              title="Expandir Painel Lateral da Prancha"
              style={{
                background: 'rgba(56, 189, 248, 0.12)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                color: '#38bdf8',
                borderRadius: '6px',
                width: '30px',
                height: '30px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <ChevronsRightIcon size={16} />
            </button>
            <div
              style={{
                writingMode: 'vertical-rl',
                transform: 'rotate(180deg)',
                fontSize: '11px',
                fontWeight: 800,
                color: '#64748b',
                letterSpacing: '0.12em',
                userSelect: 'none'
              }}
            >
              PRANCHA TÉCNICA
            </div>
          </div>
        )}

        {/* ── Área da Prancha 100% da tela ── */}
        <div
          className="technical-drawing-desk"
          style={{
            flex: 1,
            height: '100%',
            minWidth: 0,
            overflowY: 'auto',
            overflowX: 'auto',
            backgroundColor: '#070b14',
            backgroundImage: \`
              radial-gradient(ellipse at 50% 120px, rgba(14, 165, 233, 0.15) 0%, transparent 65%),
              linear-gradient(rgba(56, 189, 248, 0.05) 1px, transparent 1px),
              linear-gradient(90deg, rgba(56, 189, 248, 0.05) 1px, transparent 1px),
              linear-gradient(rgba(56, 189, 248, 0.018) 1px, transparent 1px),
              linear-gradient(90deg, rgba(56, 189, 248, 0.018) 1px, transparent 1px)
            \`,
            backgroundSize: '100% 100%, 80px 80px, 80px 80px, 16px 16px, 16px 16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '24px 24px 60px 24px',
            boxSizing: 'border-box'
          }}
        >
          {renderPaperSvg()}
        </div>
      </div>
    );
  }\n\n`;

content = content.slice(0, content.indexOf(returnStatement)) + workspaceReturnBlock + content.slice(content.indexOf(returnStatement));

fs.writeFileSync(filePath, content, 'utf8');
console.log('Successfully refactored TechnicalDrawingModal with left sidebar layout for workspace');
