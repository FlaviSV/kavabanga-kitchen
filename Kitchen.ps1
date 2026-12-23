param([switch]$Setup)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$nodeExe = & "$PSScriptRoot\ResolveKitchenNode.ps1"
if (-not (Test-Path 'node_modules/vite/bin/vite.js')) {
  npm.cmd ci
  if ($LASTEXITCODE) { throw 'npm ci failed' }
}
& $nodeExe node_modules/vite/bin/vite.js build
if ($LASTEXITCODE) { throw 'Build failed' }
if ($Setup) {
  $password = Read-Host 'Пароль admin (от 12 символов)' -AsSecureString
  try {
    $env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $password).Password
    & $nodeExe --env-file-if-exists=.env bootstrap.js
    if ($LASTEXITCODE) { throw 'Bootstrap failed' }
  } finally {
    Remove-Item Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue
    $password.Dispose()
  }
}
& $nodeExe --env-file-if-exists=.env server.js
