const fs = require('fs');
const readline = require('readline');

async function readStepsAround() {
  const fileStream = fs.createReadStream('C:/Users/wellf/.gemini/antigravity/brain/c3c258ae-d120-4b73-b145-e038f0641043/.system_generated/logs/transcript_full.jsonl');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  for await (const line of rl) {
    if (!line) continue;
    try {
      const p = JSON.parse(line);
      if (p.step_index === 5488 || p.step_index === 5527) {
        console.log(`Step ${p.step_index}:`, p.content);
      }
      if (p.step_index === 5526 || p.step_index === 5550) {
        console.log(`Step ${p.step_index} (${p.type}):`, typeof p.content === 'string' ? p.content.slice(0, 300) : '');
      }
    } catch(e) {}
  }
}
readStepsAround();
