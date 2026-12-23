$bundled = Join-Path $HOME '.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
if (Test-Path -LiteralPath $bundled -PathType Leaf) { return $bundled }
$installed = Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
if ($installed) { return $installed.Source }
throw 'Не найден Node.js. Установите Node.js 24 и повторите запуск.'
