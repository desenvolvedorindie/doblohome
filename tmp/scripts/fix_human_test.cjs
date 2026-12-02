const fs = require('fs');
const path = require('path');

const testPath = path.resolve('tests/humanFigure.test.ts');
let testContent = fs.readFileSync(testPath, 'utf8');

testContent = testContent.replace(
  "    const container = document.createElement('div');\n    // Mock minimal scene manager behavior\n    const builder = new HumanFigureBuilder();",
  "    // Mock minimal scene manager behavior\n    const builder = new HumanFigureBuilder();"
);

fs.writeFileSync(testPath, testContent, 'utf8');
console.log('Fixed document reference in humanFigure.test.ts');
