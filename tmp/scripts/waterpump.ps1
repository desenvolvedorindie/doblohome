$u=New-Object Text.UTF8Encoding($false)
$p='src\data\waterPumpPresets.ts'
$t=[IO.File]::ReadAllText($p,$u)
$i=$t.IndexOf('const WATER_PUMP_PRESETS_STORAGE_KEY')
$tail=[IO.File]::ReadAllText('tmp\scripts\waterpump_tail.txt',$u)
if($t.Contains("`r`n")){$tail=$tail -replace "`r?`n","`r`n"}
[IO.File]::WriteAllText($p,$t.Substring(0,$i)+$tail,$u)

$p='src\context\solar\usePresetsManager.ts'
$t=[IO.File]::ReadAllText($p,$u)
$nl= if($t.Contains("`r`n")){"`r`n"}else{"`n"}
$a=$t.IndexOf('  const addWaterPumpPreset =')
$b=$t.IndexOf('  const resetWaterPumpPresetsToDefault')
$new="  const addWaterPumpPreset = (_presetData: Omit<WaterPumpPreset, 'id' | 'isDefault'>) => {${nl}    flashToast('ℹ️ Bombas são modelos predefinidos no projeto (sem cadastro manual).');${nl}  };${nl}${nl}  const updateWaterPumpPreset = (_id: string, _updates: Partial<WaterPumpPreset>) => {${nl}    flashToast('ℹ️ Bombas são modelos predefinidos e não podem ser editadas.');${nl}  };${nl}${nl}  const removeWaterPumpPreset = (_id: string) => {${nl}    flashToast('⚠️ Não é permitido excluir modelos predefinidos de bomba.');${nl}  };${nl}${nl}"
$t=$t.Substring(0,$a)+$new+$t.Substring($b)
$t=$t.Replace("  saveWaterPumpPresets,${nl}","")
[IO.File]::WriteAllText($p,$t,$u)

$p='src\components\Header.tsx'
$t=[IO.File]::ReadAllText($p,$u)
[IO.File]::WriteAllText($p,$t,$u)
