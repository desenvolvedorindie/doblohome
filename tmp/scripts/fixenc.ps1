$p = "src\three\AwningSystem.ts"
$t = [IO.File]::ReadAllText((Resolve-Path $p), [Text.Encoding]::UTF8)
$b = [Text.Encoding]::GetEncoding(1252).GetBytes($t)
$fixed = [Text.Encoding]::UTF8.GetString($b)
[IO.File]::WriteAllText((Resolve-Path $p), $fixed, (New-Object Text.UTF8Encoding($false)))
