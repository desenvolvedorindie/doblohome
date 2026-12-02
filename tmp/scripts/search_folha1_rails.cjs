const fs = require('fs');

const content = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf8');
const lines = content.split('\n');

console.log('Total lines:', lines.length);

lines.forEach((line, idx) => {
  if (idx < 915) { // Folha 1
    if (line.toLowerCase().includes('corredi') || line.toLowerCase().includes('heavy duty') || line.toLowerCase().includes('telesc') || line.toLowerCase().includes('slide') || line.toLowerCase().includes('folga') || line.toLowerCase().includes('gaveta')) {
      console.log(`${idx + 1}: ${line.trim()}`);
    }
  }
});
