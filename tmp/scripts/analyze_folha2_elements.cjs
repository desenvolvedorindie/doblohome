const fs = require('fs');

const content = fs.readFileSync('tmp/scripts/folha2_extract.txt', 'utf8');

// Find sections
const lines = content.split('\n');
let currentSection = '';
lines.forEach((line, idx) => {
  if (line.includes('<g transform=') || line.includes('fontSize="11"') || line.includes('fontSize="8.5"') || line.includes('fontSize="10"') || line.includes('fontSize="9.5"')) {
    console.log(`${idx + 1}: ${line.trim()}`);
  }
});
