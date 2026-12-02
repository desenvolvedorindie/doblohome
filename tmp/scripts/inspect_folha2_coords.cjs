const fs = require('fs');

const content = fs.readFileSync('src/components/modals/TechnicalDrawingModal.tsx', 'utf8');
const lines = content.split('\n');

for (let i = 910; i < 940; i++) {
  console.log(`${i + 1}: ${lines[i]}`);
}
console.log('--- 1000 to 1020 ---');
for (let i = 1000; i < 1020; i++) {
  console.log(`${i + 1}: ${lines[i]}`);
}
console.log('--- 1290 to 1320 ---');
for (let i = 1290; i < 1320; i++) {
  console.log(`${i + 1}: ${lines[i]}`);
}
console.log('--- 1380 to 1400 ---');
for (let i = 1380; i < 1400; i++) {
  console.log(`${i + 1}: ${lines[i]}`);
}
console.log('--- 1455 to 1475 ---');
for (let i = 1455; i < 1475; i++) {
  console.log(`${i + 1}: ${lines[i]}`);
}
console.log('--- 1530 to 1550 ---');
for (let i = 1530; i < 1550; i++) {
  console.log(`${i + 1}: ${lines[i]}`);
}
