function optimizeCorkRollPlan(items, rollLengthM = 10) {
  const rollLengthMm = rollLengthM * 1000;
  const pieces = [];
  items.forEach(it => {
    for (let i = 0; i < it.qty; i++) {
      pieces.push({
        pieceId: `${it.id}_${i}`,
        label: it.name,
        lengthMm: it.lengthMm,
        widthMm: it.widthMm,
        purpose: it.purpose,
        categoryKey: it.categoryKey
      });
    }
  });

  pieces.sort((a, b) => b.lengthMm - a.lengthMm);

  const rolls = [];
  pieces.forEach(p => {
    let placed = false;
    for (const r of rolls) {
      if (r.usedMm + p.lengthMm <= rollLengthMm) {
        const color = p.categoryKey === 'seating' ? '#f59e0b' : p.categoryKey === 'between_panels' ? '#38bdf8' : p.categoryKey === 'perimeter' ? '#34d399' : '#a78bfa';
        r.segments.push({ ...p, color, pct: +(p.lengthMm / rollLengthMm * 100).toFixed(2) });
        r.usedMm += p.lengthMm;
        r.cutsCount += 1;
        placed = true;
        break;
      }
    }
    if (!placed) {
      const color = p.categoryKey === 'seating' ? '#f59e0b' : p.categoryKey === 'between_panels' ? '#38bdf8' : p.categoryKey === 'perimeter' ? '#34d399' : '#a78bfa';
      rolls.push({
        rollIndex: rolls.length + 1,
        rollLengthMm,
        usedMm: p.lengthMm,
        wasteMm: 0,
        efficiencyPct: 0,
        cutsCount: 1,
        segments: [{ ...p, color, pct: +(p.lengthMm / rollLengthMm * 100).toFixed(2) }]
      });
    }
  });

  let totalUsedMm = 0;
  rolls.forEach(r => {
    r.wasteMm = rollLengthMm - r.usedMm;
    r.efficiencyPct = +((r.usedMm / rollLengthMm) * 100).toFixed(1);
    totalUsedMm += r.usedMm;
  });

  const totalRolledM = +(rolls.length * rollLengthM).toFixed(2);
  const totalLengthNeededM = +(totalUsedMm / 1000).toFixed(2);
  const totalLeftoverM = +(totalRolledM - totalLengthNeededM).toFixed(2);
  const overallEfficiencyPct = rolls.length > 0 ? +((totalUsedMm / (rolls.length * rollLengthMm)) * 100).toFixed(1) : 0;

  return {
    rollLengthM,
    rollLengthMm,
    totalRolls: rolls.length,
    totalLengthNeededM,
    totalRolledM,
    totalLeftoverM,
    overallEfficiencyPct,
    rolls
  };
}

const mockItems = [
  { id: '1', name: 'Filete Lateral 1270mm', lengthMm: 1270, widthMm: 30, qty: 8, categoryKey: 'seating', purpose: 'Moldura lateral' },
  { id: '2', name: 'Filete Topo 616mm', lengthMm: 616, widthMm: 30, qty: 8, categoryKey: 'seating', purpose: 'Moldura topo' },
  { id: '3', name: 'Filete Seam 1270mm', lengthMm: 1270, widthMm: 30, qty: 2, categoryKey: 'between_panels', purpose: 'Entre placas' }
];

const res10 = optimizeCorkRollPlan(mockItems, 10);
console.log('Result 10m roll:', res10.totalRolls, 'rolls, needed:', res10.totalLengthNeededM, 'm, left:', res10.totalLeftoverM, 'm, eff:', res10.overallEfficiencyPct + '%');
res10.rolls.forEach(r => console.log('Roll #' + r.rollIndex, 'cuts:', r.cutsCount, 'used:', r.usedMm + 'mm', 'waste:', r.wasteMm + 'mm', 'eff:', r.efficiencyPct + '%'));
