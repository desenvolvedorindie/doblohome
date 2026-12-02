const fs = require('fs');

const content = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf8');
const lines = content.split('\n');

console.log('Total lines:', lines.length);

lines.forEach((line, idx) => {
  if (line.includes('PERSPECTIVA') || line.includes('PLANTA BAIXA') || line.includes('ELEVAÇÃO') || line.includes('PLANO DE CORTE') || line.includes('ESPECIFICAÇÕES')) {
    console.log(`${idx + 1}: ${line.trim()}`);
  }
});
