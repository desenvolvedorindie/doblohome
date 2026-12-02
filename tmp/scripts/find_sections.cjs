const fs = require('fs');

const content = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf8');

const folha1Start = content.indexOf("{/* ════════════════════════════════════════════════════════════════\n          FOLHA 01 / 02:");
const folha2Start = content.indexOf("{/* ════════════════════════════════════════════════════════════════\n          FOLHA 02 / 02:");
const svgEnd = content.indexOf("</svg>");

console.log('folha1Start:', folha1Start);
console.log('folha2Start:', folha2Start);
console.log('svgEnd:', svgEnd);
