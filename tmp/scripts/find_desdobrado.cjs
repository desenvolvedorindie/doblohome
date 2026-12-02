const fs = require('fs');
const content = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf8');

const regex = /TOLDO DESDOBRADO/g;
let match;
while ((match = regex.exec(content)) !== null) {
  const lineNo = content.slice(0, match.index).split('\n').length;
  console.log(`Found at line ${lineNo}`);
}
