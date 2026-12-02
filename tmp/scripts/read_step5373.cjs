const fs = require('fs');
const readline = require('readline');

async function readStep5373() {
  const fileStream = fs.createReadStream('C:/Users/wellf/.gemini/antigravity/brain/c3c258ae-d120-4b73-b145-e038f0641043/.system_generated/logs/transcript_full.jsonl');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  for await (const line of rl) {
    if (!line) continue;
    try {
      const p = JSON.parse(line);
      if (p.step_index >= 5370 && p.step_index <= 5380 && p.source === 'USER_EXPLICIT') {
        console.log(`Step ${p.step_index}:`, p.content);
      }
    } catch(e) {}
  }
}
readStep5373();
