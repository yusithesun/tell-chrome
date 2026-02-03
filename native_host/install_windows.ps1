param(
  [Parameter(Mandatory = $true)]
  [string]$ExtensionId,
  [ValidateSet("chrome", "chromium")]
  [string]$Browser = "chrome"
)

$ErrorActionPreference = "Stop"

$hostName = "tell.whisper"
$hostDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$manifestPath = Join-Path $hostDir "$hostName.json"
$wrapperRelPath = "tell-whisper-host.cmd"
$wrapperPath = Join-Path $hostDir $wrapperRelPath

if (!(Test-Path $wrapperPath)) {
  throw "Missing wrapper: $wrapperPath"
}

$origin = "chrome-extension://$ExtensionId/"
$manifest = @{
  name = $hostName
  description = "Tell Local Whisper helper"
  path = $wrapperRelPath
  type = "stdio"
  allowed_origins = @($origin)
}

$manifestJson = $manifest | ConvertTo-Json -Depth 4
Set-Content -Path $manifestPath -Value $manifestJson -Encoding UTF8

if ($Browser -eq "chromium") {
  $regBase = "HKCU:\Software\Chromium\NativeMessagingHosts"
} else {
  $regBase = "HKCU:\Software\Google\Chrome\NativeMessagingHosts"
}

$keyPath = Join-Path $regBase $hostName
New-Item -Path $keyPath -Force | Out-Null
New-ItemProperty -Path $keyPath -Name "(default)" -Value $manifestPath -PropertyType String -Force | Out-Null

Write-Output "Installed native messaging host '$hostName' for $Browser."
Write-Output "Manifest: $manifestPath"
Write-Output "Allowed origin: $origin"
