const fs = require('fs');

const content = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf8');

const regexes = [
  /corrediça/gi,
  /heavy duty/gi,
  /telesc/gi,
  /19,1 mm/gi,
  /19mm/gi
];

regexes.forEach(r => {
  let m;
  let count = 0;
  while ((m = r.exec(content)) !== null) {
    if (m.index < content.indexOf('{activeSheet === \'awning\' && (')) {
      count++;
      const lineNo = content.slice(0, m.index).split('\n').length;
      console.log(`[${r.source}] Line ${lineNo}: ${content.slice(Math.max(0, m.index - 30), Math.min(content.length, m.index + 50)).replace(/\n/g, ' ')}`);
    }
  }
  console.log(`Total for ${r.source}: ${count}`);
});
