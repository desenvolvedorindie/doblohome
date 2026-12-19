$p='src\components\module-wiring\ModuleWiringView.tsx'
$t=[IO.File]::ReadAllText($p)
$nl = if($t.Contains("`r`n")){"`r`n"}else{"`n"}
function rep($old,$new){ if(-not $script:t.Contains($old)){throw "missing: $old"}; $script:t=$script:t.Replace($old,$new) }

rep "import { getMpptPresetById } from '../../data/mpptPresets';" "import { getMpptPresetById } from '../../data/mpptPresets';${nl}import { getB2bPresetById } from '../../data/b2bPresets';"
rep "    mpptPresets,${nl}    activeMpptPresetId,${nl}    selectMpptPreset,${nl}  } = useSolar();" "    mpptPresets,${nl}    activeMpptPresetId,${nl}    selectMpptPreset,${nl}    b2bPresets,${nl}    activeB2bPresetId,${nl}    selectB2bPreset,${nl}  } = useSolar();"

# dims
$dims=@"
    if (item.id === 'b2b') {
      const preset = getB2bPresetById(item.presetId || activeB2bPresetId);
      const rotDeg = Number(item.rotationDeg || 0);
      const isRot90 = rotDeg === 90 || rotDeg === 270;
      return {
        cw: isRot90 ? preset.dimensionsMm.height : preset.dimensionsMm.width,
        ch: isRot90 ? preset.dimensionsMm.width : preset.dimensionsMm.height,
      };
    }
    const rawW = meta?.dimensionsMm.width || 100;
"@ -replace "`r?`n",$nl
rep "    const rawW = meta?.dimensionsMm.width || 100;" $dims.TrimEnd()

# svg
$svg=@"
                      {/* Desenho técnico fiel OLYS DC-DC B2B 30A / 60A */}
                      {item.id === 'b2b' && (() => {
                        const preset = getB2bPresetById(item.presetId || activeB2bPresetId);
                        const is60 = preset.chargingAmps >= 60;
                        const bw = preset.dimensionsMm.width;
                        const bh = preset.dimensionsMm.height;
                        const rotDeg = Number(item.rotationDeg || 0);
                        const top = cy - bh / 2;
                        const bodyBottom = cy + bh / 2 - 30;
                        const left = cx - bw / 2;
                        const sx = cx - 3 + 19.5;
                        const stripL = cx - 3;
                        const stripW = 39;
                        const fins = [] as number[];
                        for (let x = cx - 83; x <= stripL - 3; x += 9) fins.push(x);
                        for (let x = stripL + stripW + 3; x <= cx + 83; x += 9) fins.push(x);
                        return (
                          <g transform={`rotate(${rotDeg} ${cx} ${cy})`}>
                            <rect x={left} y={top} width={bw} height={bodyBottom - top} fill="#1a1c20" />
                            <rect x={cx - 85} y={top} width={170} height={bodyBottom - top} fill="#14161a" />
                            {fins.map((x) => (
                              <line key={`b2b_fin_${x}`} x1={x} y1={top + 2} x2={x} y2={bodyBottom - 2} stroke="#2b2f36" strokeWidth={2.4} />
                            ))}
                            <rect x={stripL} y={top} width={stripW} height={bodyBottom - top} fill="#16181c" stroke="#2b2f36" strokeWidth={0.6} />
                            {[-1, 1].map((s) => [top + 28, bodyBottom - 28].map((yy) => (
                              <rect key={`b2b_slot_${s}_${yy}`} x={cx + s * 90 - 2.5} y={yy - 6} width={5} height={12} rx={2.5} fill="#050505" />
                            )))}
                            <text transform={`translate(${sx - 6} ${bodyBottom - 38}) rotate(-90)`} fill="#f1f5f9" fontSize={17} fontWeight={900} textAnchor="start">OLYS</text>
                            <text transform={`translate(${sx - 5} ${cy - 20}) rotate(-90)`} fill="#e2e8f0" fontSize={8} fontWeight={800} textAnchor="middle">DC-DC BATTERY CHARGER</text>
                            <text transform={`translate(${sx + 8} ${cy - 20}) rotate(-90)`} fill="#cbd5e1" fontSize={6.5} fontWeight={600} textAnchor="middle">{`B2B: 12V-12V,${is60 ? 60 : 30}A`}</text>
                            {[{ dx: -30, c: '#9f232c' }, { dx: -10, c: '#181a1e' }, { dx: 10, c: '#9f232c' }].map((tm) => (
                              <g key={`b2b_term_${tm.dx}`}>
                                <rect x={cx + tm.dx - 9.5} y={bodyBottom} width={19} height={30} rx={2} fill={tm.c} stroke="#0a0a0a" strokeWidth={0.6} />
                                <circle cx={cx + tm.dx} cy={bodyBottom + 7} r={3} fill="#d1d5db" />
                                <rect x={cx + tm.dx - 4.5} y={bodyBottom + 17} width={9} height={12} rx={is60 ? 4.5 : 1} fill="#e5e7eb" />
                              </g>
                            ))}
                            <rect x={cx + 32} y={bodyBottom + 8} width={26} height={14} rx={1.5} fill="#22c55e" />
                            {[0, 1, 2, 3, 4, 5].map((i) => (
                              <rect key={`b2b_pin_${i}`} x={cx + 34 + i * 4.2} y={bodyBottom + 13} width={3} height={7} fill="#14532d" />
                            ))}
                            <rect x={cx + 36} y={bodyBottom + 1} width={20} height={6} fill="#e11d48" />
                            <rect x={cx + 64} y={bodyBottom + 2} width={12} height={6} fill="#f1f5f9" />
                            <rect x={cx + 64} y={bodyBottom + 16} width={12} height={10} fill="#0a0a0a" />
                            {[28, 36, 44, 52].map((lx, i) => (
                              <circle key={`b2b_led_${lx}`} cx={cx + lx} cy={bodyBottom - 3} r={1.6} fill={['#22c55e', '#facc15', '#22c55e', '#ef4444'][i]} />
                            ))}
                          </g>
                        );
                      })()}
                      <text
                        x={cx}
                        y={
                          item.id === 'busbar_pos' ||
"@ -replace "`r?`n",$nl
$old="                      <text${nl}                        x={cx}${nl}                        y={${nl}                          item.id === 'busbar_pos' ||"
rep $old $svg.TrimEnd()
rep "                          item.id === 'mppt' ||${nl}                          (item.id === 'battery'" "                          item.id === 'mppt' ||${nl}                          item.id === 'b2b' ||${nl}                          (item.id === 'battery'"

# selector
$sel=@"
                {selectedItem.id === 'b2b' && (() => {
                  const activePreset = getB2bPresetById(selectedItem.presetId || activeB2bPresetId);
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <span style={{ color: '#94a3b8' }}>Modelo do B2B:</span>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                        {b2bPresets.map((preset) => {
                          const isAct = activePreset.id === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                handleUpdateItem(getItemKey(selectedItem), { presetId: preset.id });
                                selectB2bPreset(preset.id);
                              }}
                              style={{
                                padding: '5px 7px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '9.5px',
                                fontWeight: 700,
                                textAlign: 'left',
                                border: isAct ? '1.5px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.3)',
                                background: isAct ? 'rgba(56, 189, 248, 0.2)' : 'rgba(15, 23, 42, 0.9)',
                                color: isAct ? '#bae6fd' : '#cbd5e1',
                                lineHeight: 1.25,
                              }}
                            >
                              <div>OLYS {preset.chargingAmps}A</div>
                              <div style={{ fontSize: '8.5px', opacity: 0.85, fontWeight: 500 }}>
                                {preset.dimensionsMm.width}×{preset.dimensionsMm.height}×{preset.dimensionsMm.depth} mm · {preset.weightKg.toFixed(1).replace('.', ',')} kg
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {selectedItem.id === 'fuse_box' && (() => {
"@ -replace "`r?`n",$nl
rep "                {selectedItem.id === 'fuse_box' && (() => {" $sel.TrimEnd()
[IO.File]::WriteAllText($p,$t)
