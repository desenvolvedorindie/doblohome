const fs = require('fs');
const path = require('path');

const filePath = path.resolve('src/components/modals/TechnicalDrawingModal.tsx');
let content = fs.readFileSync(filePath, 'utf8');

content = content.replace(
  '  const renderPaperSvg = () => (\n    {/* ── Folha Técnica SVG (Prancha de Engenharia) ── */}\n      <div',
  '  const renderPaperSvg = () => (\n      <div'
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Fixed renderPaperSvg JSX syntax');
