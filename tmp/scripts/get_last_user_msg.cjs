const fs = require('fs');
const readline = require('readline');

async function getLastUserMsg() {
  const fileStream = fs.createReadStream('C:/Users/wellf/.gemini/antigravity/brain/c3c258ae-d120-4b73-b145-e038f0641043/.system_generated/logs/transcript_full.jsonl');
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity
  });

  let userMsgs = [];
  for await (const line of rl) {
    if (!line) continue;
    try {
      const parsed = JSON.parse(line);
      if (parsed.source === 'USER' || parsed.type === 'USER' || parsed.role === 'user') {
        userMsgs.push(parsed);
      }
    } catch(e) {}
  }

  const lastFew = userMsgs.slice(-3);
  lastFew.forEach(m => {
    console.log(`Step ${m.step_index}:`, typeof m.content === 'string' ? m.content.slice(0, 300) : JSON.stringify(m.content).slice(0, 300));
  });
}
getLastUserMsg();
