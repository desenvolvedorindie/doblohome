const fs = require('fs');
const file = fs.readFileSync('src/utils/awningHardwareUtils.ts', 'utf-8');
const lines = file.split('\n');

for (let i = 380; i < 460; i++) {
  console.log(lines[i]);
}
