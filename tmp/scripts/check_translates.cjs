const fs = require('fs');
const content = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf8');

const regex = /<g transform="translate\(([^)]+)\)"/g;
let m;
while ((m = regex.exec(content)) !== null) {
  const lineNo = content.slice(0, m.index).split('\n').length;
  console.log(`Line ${lineNo}: translate(${m[1]})`);
}
