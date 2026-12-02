const fs = require('fs');
const content = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf8');

const svgMatch = content.match(/<svg[^>]+>/g);
console.log('SVG tags:', svgMatch);
