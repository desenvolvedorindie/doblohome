const fs = require('fs');
const readline = require('readline');

async function getLastUserInputs() {
  const fileStream = fs.createReadStream('C:/Users/wellf/.gemini/antigravity/brain/c3c258ae-d120-4b73-b145-e038f0641043/.system_generated/logs/transcript_full.jsonl');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  const inputs = [];
  for await (const line of rl) {
    if (!line) continue;
    try {
      const p = JSON.parse(line);
      if (p.source === 'USER_EXPLICIT' || p.type === 'USER_INPUT') {
        inputs.push(p);
      }
    } catch(e) {}
  }
  const lastFew = inputs.slice(-4);
  lastFew.forEach(item => {
    console.log(`Step ${item.step_index}:`);
    console.log(JSON.stringify(item.content, null, 2));
  });
}
getLastUserInputs();
