param(
  [ValidateSet("chrome", "chromium")]
  [string]$Browser = "chrome"
)

$ErrorActionPreference = "Stop"

$hostName = "tell.whisper"

if ($Browser -eq "chromium") {
  $regBase = "HKCU:\Software\Chromium\NativeMessagingHosts"
} else {
  $regBase = "HKCU:\Software\Google\Chrome\NativeMessagingHosts"
}

$keyPath = Join-Path $regBase $hostName
if (Test-Path $keyPath) {
  Remove-Item -Path $keyPath -Recurse -Force
  Write-Output "Removed registry key: $keyPath"
} else {
  Write-Output "Registry key not found: $keyPath"
}
