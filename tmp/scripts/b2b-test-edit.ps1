$p='tests\cadastravelElectronics.test.ts'
$t=[IO.File]::ReadAllText($p)
$a=$t.IndexOf("    it('deve cadastrar um novo carregador B2B de 50A'")
$b=$t.IndexOf("  describe('4. Integra")
$nl= if($t.Contains("`r`n")){"`r`n"}else{"`n"}
$new="    it('B2B são presets curados (30A e 60A) e ignoram cadastros salvos', () => {${nl}      const custom: B2bPreset = { ...loadB2bPresets()[0], id: 'b2b_custom_50a', chargingAmps: 50 };${nl}      saveB2bPresets([...loadB2bPresets(), custom]);${nl}      const loaded = loadB2bPresets();${nl}      expect(loaded.find(p => p.id === 'b2b_custom_50a')).toBeUndefined();${nl}      expect(loaded.map(p => p.chargingAmps)).toEqual([30, 60]);${nl}    });${nl}  });${nl}${nl}"
$t=$t.Substring(0,$a)+$new+$t.Substring($b)
[IO.File]::WriteAllText($p,$t)
