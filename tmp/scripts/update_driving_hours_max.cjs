const fs = require('fs');
const path = require('path');

const rightPanelPath = path.resolve('src/components/rightpanel/RightPanelChargersCard.tsx');
let rightPanelContent = fs.readFileSync(rightPanelPath, 'utf-8');

const regex = /onClick=\{\(\) => setB2BEngineHours\(Math\.min\(12, b2bCharger\.engineHoursPerDay \+ 0\.5\)\)\}\s*title="Aumentar 30 min"/;

if (regex.test(rightPanelContent)) {
  rightPanelContent = rightPanelContent.replace(regex, `onClick={() => setB2BEngineHours(Math.min(24, b2bCharger.engineHoursPerDay + 0.5))}\n                      title="Aumentar 30 min (até 24h/dia)"`);
  fs.writeFileSync(rightPanelPath, rightPanelContent, 'utf-8');
  console.log('Successfully updated RightPanelChargersCard.tsx to Math.min(24, ...)!');
} else {
  console.error('Regex did not match in RightPanelChargersCard.tsx');
  process.exit(1);
}
