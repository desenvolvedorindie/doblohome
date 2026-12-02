const fs = require('fs');
const content = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf8');

const folha2Start = content.indexOf('{activeSheet === \'awning\' && (');
const folha2Content = content.slice(folha2Start);
console.log('Folha 2 length:', folha2Content.length);

fs.writeFileSync('tmp/scripts/folha2_extract.txt', folha2Content, 'utf8');
console.log('Saved to tmp/scripts/folha2_extract.txt');
