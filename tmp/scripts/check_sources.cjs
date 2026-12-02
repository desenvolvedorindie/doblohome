const fs = require('fs');
const readline = require('readline');

async function checkSources() {
  const fileStream = fs.createReadStream('C:/Users/wellf/.gemini/antigravity/brain/c3c258ae-d120-4b73-b145-e038f0641043/.system_generated/logs/transcript.jsonl');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  const sources = new Set();
  const types = new Set();
  for await (const line of rl) {
    if (!line) continue;
    try {
      const p = JSON.parse(line);
      if (p.source) sources.add(p.source);
      if (p.type) types.add(p.type);
    } catch(e) {}
  }
  console.log('Sources:', Array.from(sources));
  console.log('Types:', Array.from(types));
}
checkSources();
