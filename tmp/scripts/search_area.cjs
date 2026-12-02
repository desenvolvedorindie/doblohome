const fs = require('fs');
const content = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf8');

const lines = content.split('\n');
lines.forEach((l, idx) => {
  if (l.toLowerCase().includes('rea')) {
    console.log(`${idx + 1}: ${l}`);
  }
});
