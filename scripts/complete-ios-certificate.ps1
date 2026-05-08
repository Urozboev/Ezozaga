param(
  [string]$CerPath = "release\ios-signing\AppleDistribution.cer",
  [string]$PfxPath = "release\ios-signing\AppleDistribution.p12",
  [Parameter(Mandatory = $true)]
  [string]$PfxPassword
)

$ErrorActionPreference = "Stop"

$resolvedCer = Resolve-Path $CerPath
$resolvedPfx = Join-Path (Get-Location) $PfxPath

Write-Host "Accepting Apple certificate from $resolvedCer"
certreq -accept $resolvedCer | Out-Host

Start-Sleep -Seconds 2

$cert = Get-ChildItem Cert:\CurrentUser\My |
  Where-Object { $_.HasPrivateKey -and $_.Subject -like "*Apple Distribution*" } |
  Sort-Object NotBefore -Descending |
  Select-Object -First 1

if (-not $cert) {
  throw "Apple Distribution certificate with a private key was not found in Cert:\CurrentUser\My"
}

$securePassword = ConvertTo-SecureString -String $PfxPassword -Force -AsPlainText

Export-PfxCertificate `
  -Cert $cert `
  -FilePath $resolvedPfx `
  -Password $securePassword | Out-Null

Write-Host ""
Write-Host "Done."
Write-Host "P12 file: $resolvedPfx"
Write-Host ""
Write-Host "Base64 command:"
Write-Host "[Convert]::ToBase64String([IO.File]::ReadAllBytes('$resolvedPfx'))"
