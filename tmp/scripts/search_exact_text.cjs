const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const full = path.join(dir, file);
    const stat = fs.statSync(full);
    if (stat && stat.isDirectory()) {
      if (!full.includes('node_modules') && !full.includes('.git') && !full.includes('dist')) {
        results = results.concat(walk(full));
      }
    } else {
      if (file.endsWith('.tsx')) {
        results.push(full);
      }
    }
  });
  return results;
}

const files = walk('./src');
for (const f of files) {
  const content = fs.readFileSync(f, 'utf8');
  const lines = content.split('\n');
  lines.forEach((line, idx) => {
    if (line.includes('Inferior') && line.includes('Superior')) {
      console.log(`${f}:${idx+1} -> ${line.trim()}`);
    }
  });
}
