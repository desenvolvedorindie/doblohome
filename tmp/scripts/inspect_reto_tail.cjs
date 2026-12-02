const fs = require('fs');
const content = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf8');

const idxReto = content.indexOf('<g id="folha-02-toldo-reto">');
console.log('idxReto:', idxReto);
if (idxReto !== -1) {
  const tail = content.slice(idxReto + 1000);
  console.log('Tail length:', tail.length);
  const endIdx = content.indexOf('</svg>');
  console.log('end of file around </svg>:\n', content.slice(endIdx - 150, endIdx + 50));
}
