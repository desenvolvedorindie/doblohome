const fs = require('fs');
const file = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf-8');
const lines = file.split('\n');

console.log('--- Line 1400-1460 (Batwing Section 4) ---');
console.log(lines.slice(1405, 1465).join('\n'));

console.log('--- Line 1785-1810 (Reto Section 4) ---');
console.log(lines.slice(1785, 1810).join('\n'));
