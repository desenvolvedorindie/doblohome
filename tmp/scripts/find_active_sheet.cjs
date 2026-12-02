const fs = require('fs');
const content = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf8');

const lines = content.split('\n');
lines.forEach((l, i) => {
  if (l.includes("activeSheet ===") || l.includes("activeSheet !==")) {
    console.log(`${i + 1}: ${l}`);
  }
});
