const fs = require('fs');
const path = require('path');

const filePath = path.resolve('src/components/modals/TechnicalDrawingModal.tsx');
let code = fs.readFileSync(filePath, 'utf8');

// 1. Expandir maxWidth do modal e barra de ações de 1150px para 1440px
code = code.replace(/maxWidth:\s*'1150px'/g, "maxWidth: '1440px'");
code = code.replace(/maxHeight:\s*'calc\(92vh - 60px\)'/g, "maxHeight: 'calc(94vh - 55px)'");

// 2. Expandir viewBox do SVG de 0 0 1080 740 para 0 0 1350 860
code = code.replace(/viewBox="0 0 1080 740"/g, 'viewBox="0 0 1350 860"');
code = code.replace(/<rect x="0" y="0" width="1080" height="740"/g, '<rect x="0" y="0" width="1350" height="860"');
code = code.replace(/<rect x="15" y="15" width="1050" height="710"/g, '<rect x="15" y="15" width="1320" height="830"');
code = code.replace(/<rect x="20" y="20" width="1040" height="700"/g, '<rect x="20" y="20" width="1310" height="820"');

// 3. Em Folha 1 (Rack):
// Ajustar View 2 (Perspectiva 3D) de translate(540, 45) para translate(660, 45) e width 620
code = code.replace(/<g transform="translate\(540, 45\)">\s*<rect x="0" y="0" width="500" height="190"/g, '<g transform="translate(660, 45)">\n            <rect x="0" y="0" width="620" height="190"');
// Ajustar Vista Lateral de translate(720, 260) para translate(880, 260)
code = code.replace(/<g transform="translate\(720, 260\)">/g, '<g transform="translate(860, 260)">');
// Ajustar Carimbo de Folha 1 de translate(540, 475) com width 500 para translate(760, 580) com width 540
code = code.replace(/<g transform="translate\(540, 475\)">\s*<rect x="0" y="0" width="500" height="215"/g, '<g transform="translate(760, 580)">\n            <rect x="0" y="0" width="540" height="230"');
code = code.replace(/<line x1="0" y1="38" x2="500" y2="38"/g, '<line x1="0" y1="38" x2="540" y2="38"');
code = code.replace(/<line x1="0" y1="74" x2="500" y2="74"/g, '<line x1="0" y1="74" x2="540" y2="74"');
code = code.replace(/<line x1="0" y1="110" x2="500" y2="110"/g, '<line x1="0" y1="110" x2="540" y2="110"');
code = code.replace(/<line x1="0" y1="150" x2="500" y2="150"/g, '<line x1="0" y1="150" x2="540" y2="150"');
code = code.replace(/<line x1="0" y1="182" x2="500" y2="182"/g, '<line x1="0" y1="182" x2="540" y2="182"');

fs.writeFileSync(filePath, code, 'utf8');
console.log('Passo 1 concluído: Canvas e Folha 1 expandidos com sucesso.');
