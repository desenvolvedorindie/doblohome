const fs = require('fs');
const content = fs.readFileSync('C:/Users/wellf/.gemini/antigravity/brain/c3c258ae-d120-4b73-b145-e038f0641043/.system_generated/logs/transcript.jsonl', 'utf-8');
const lines = content.trim().split('\n');
console.log('Lines from 5665:');
for (let i = 5665; i < lines.length; i++) {
  try {
    const item = JSON.parse(lines[i]);
    if (item.source && item.source.startsWith('USER')) {
      console.log('User step', i, item.content);
    }
  } catch(e) {}
}
