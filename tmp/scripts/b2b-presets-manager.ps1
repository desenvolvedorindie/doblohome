$p='src\context\solar\usePresetsManager.ts'
$t=[IO.File]::ReadAllText($p)
$s=$t.IndexOf('  const addB2bPreset =')
$e=$t.IndexOf('  const resetB2bPresetsToDefault')
$new=@"
  const addB2bPreset = (_presetData: Omit<B2bPreset, 'id' | 'isDefault'>) => {
    flashToast('?? Carregadores B2B são modelos predefinidos no projeto (sem cadastro manual).');
  };

  const updateB2bPreset = (_id: string, _updates: Partial<B2bPreset>) => {
    flashToast('?? Carregadores B2B são modelos predefinidos e não podem ser editados.');
  };

  const removeB2bPreset = (_id: string) => {
    flashToast('?? Não é permitido excluir modelos predefinidos de B2B.');
  };


"@
$t=$t.Substring(0,$s)+$new+$t.Substring($e)
$t=$t.Replace("  saveB2bPresets,`r`n","").Replace("  saveB2bPresets,`n","")
[IO.File]::WriteAllText($p,$t)
