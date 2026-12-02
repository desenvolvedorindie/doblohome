const fs = require('fs');

const content = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf8');
const lines = content.split('\n');

console.log('--- FOLHA 1 TRANSFORMS ---');
lines.forEach((l, i) => {
  if (i < 915 && l.includes('transform="translate(')) {
    console.log(`${i+1}: ${l.trim()}`);
  }
});

console.log('--- FOLHA 2 TRANSFORMS ---');
lines.forEach((l, i) => {
  if (i >= 915 && l.includes('transform="translate(')) {
    console.log(`${i+1}: ${l.trim()}`);
  }
});
