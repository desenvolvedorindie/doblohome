const fs = require('fs');
const file = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf-8');
const lines = file.split('\n');

for (let i = 1160; i < 1350; i++) {
  if (lines[i].includes('PLANTA BAIXA') || lines[i].includes('1. PLANTA')) {
    console.log('Section 1 at line', i + 1);
    console.log(lines.slice(i, i + 60).join('\n'));
    break;
  }
}
