const fs = require('fs');
const content = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf8');

// Find all fontSize occurrences in folha 2
const lines = content.split('\n');
lines.forEach((l, i) => {
  if (i > 915 && l.includes('fontSize=')) {
    if (l.includes('#') || !l.includes('"')) {
      console.log(`Line ${i+1} INVALID fontSize: ${l.trim()}`);
    }
  }
});
