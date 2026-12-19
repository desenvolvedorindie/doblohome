$p='src\components\module-wiring\ModuleWiringView.tsx'
$t=[IO.File]::ReadAllText($p)
$a=$t.IndexOf('{/* Desenho técnico fiel OLYS')
$a=$t.LastIndexOf("`n",$a)+1
$endMarker="                      <text`r`n                        x={cx}"
$b=$t.IndexOf($endMarker,$a)
if($b -lt 0){$endMarker="                      <text`n                        x={cx}"; $b=$t.IndexOf($endMarker,$a)}
if($a -lt 1 -or $b -lt 0){throw "markers $a $b"}
$svg=[IO.File]::ReadAllText('tmp\scripts\b2b_svg.txt')
if($t.Contains("`r`n")){$svg=$svg -replace "`r?`n","`r`n"}
$t=$t.Substring(0,$a)+$svg+$t.Substring($b)
[IO.File]::WriteAllText($p,$t)
