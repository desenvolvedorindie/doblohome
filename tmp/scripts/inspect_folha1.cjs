const fs = require('fs');
const content = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf8');

// Find lines in folha 1
const lines = content.split('\n');
let folha1Lines = [];
let capture = false;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes("activeSheet === 'rack'")) {
    capture = true;
  }
  if (lines[i].includes("activeSheet === 'awning'")) {
    capture = false;
  }
  if (capture) {
    folha1Lines.push({ lineNum: i + 1, text: lines[i] });
  }
}

folha1Lines.forEach(l => {
  if (l.text.includes('<g transform=') || l.text.includes('fontSize=') || l.text.includes('CARIMBO') || l.text.includes('width=')) {
    if (l.text.includes('<rect') || l.text.includes('<g transform=') || l.text.includes('<text')) {
      console.log(`${l.lineNum}: ${l.text.trim()}`);
    }
  }
});
