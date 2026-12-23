param([switch]$OpenTunnel)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$nodeExe = & "$PSScriptRoot\ResolveKitchenNode.ps1"
$Host.UI.RawUI.WindowTitle = 'Kitchen — единая база и Telegram'
$listener = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($listener) {
  Write-Host 'Жду остановки прежнего сервера. В СТАРОМ окне с http://127.0.0.1:3000 нажмите Ctrl+C. Это окно оставьте открытым.' -ForegroundColor Yellow
  Wait-Process -Id $listener.OwningProcess -ErrorAction SilentlyContinue
}
if (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue) {throw 'Порт 3000 занят'}
$source = Join-Path $HOME '.kavabanga-pg'
$backup = Join-Path $HOME '.kavabanga-before-unified'
if ((Test-Path "$source/PG_VERSION") -and !(Test-Path $backup)) {
  Write-Host 'Создаю резервную копию основной базы…'
  Copy-Item -Recurse -LiteralPath $source -Destination $backup
  if (!(Test-Path "$backup/PG_VERSION")) {throw 'Проверьте резервную копию'}
  Write-Host "Копия сохранена в $backup"
}
if ($OpenTunnel) {
  & $nodeExe --env-file-if-exists=.env unified.js --open-tunnel
} else {
  & $nodeExe --env-file-if-exists=.env unified.js
}
