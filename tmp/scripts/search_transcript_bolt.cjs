const fs = require('fs');
const readline = require('readline');

async function searchTranscript() {
  const filePath = 'C:/Users/wellf/.gemini/antigravity/brain/c3c258ae-d120-4b73-b145-e038f0641043/.system_generated/logs/transcript.jsonl';
  const fileStream = fs.createReadStream(filePath);
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });
  
  for await (const line of rl) {
    if (line.includes('USER_EXPLICIT') || line.includes('USER_INPUT')) {
      if (line.includes('parafuso') || line.includes('barra') || line.includes('pilar') || line.includes('trilho') || line.includes('guia')) {
        const item = JSON.parse(line);
        console.log('--- USER REQUEST ---');
        console.log(item.content);
      }
    }
  }
}

searchTranscript();
