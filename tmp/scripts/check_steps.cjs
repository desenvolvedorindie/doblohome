const fs = require('fs');
const readline = require('readline');

async function checkSteps() {
  const fileStream = fs.createReadStream('C:/Users/wellf/.gemini/antigravity/brain/c3c258ae-d120-4b73-b145-e038f0641043/.system_generated/logs/transcript_full.jsonl');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  for await (const line of rl) {
    if (!line) continue;
    try {
      const p = JSON.parse(line);
      if (p.source === 'USER_EXPLICIT' && p.content && p.content.includes('abaixo do outro')) {
        console.log('Step Request 4:', p.step_index);
      }
      if (p.source === 'USER_EXPLICIT' && p.content && p.content.includes('painel também lateral')) {
        console.log('Step Request 5:', p.step_index);
      }
    } catch(e) {}
  }
}
checkSteps();
