const fs = require('fs');

const content = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf8');

console.log('useSolar destructuring:');
console.log(content.slice(content.indexOf('const {'), content.indexOf('} = useSolar();') + 15));
