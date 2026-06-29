# GitHub Secrets setup for Tencent COS deploy
# Run:
#   cd "e:\项目\制度法规系统"
#   powershell -ExecutionPolicy Bypass -File .\scripts\setup-github-secrets.ps1

$ErrorActionPreference = "Stop"
$Repo = "kent12306/ken"

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
    Write-Host "Installing GitHub CLI..." -ForegroundColor Yellow
    winget install --id GitHub.cli -e --accept-source-agreements --accept-package-agreements | Out-Null
    $machinePath = [System.Environment]::GetEnvironmentVariable("Path", "Machine")
    $userPath = [System.Environment]::GetEnvironmentVariable("Path", "User")
    $env:Path = "$machinePath;$userPath"
}

$needLogin = $true
try {
    gh auth status *> $null
    if ($LASTEXITCODE -eq 0) { $needLogin = $false }
} catch {
    $needLogin = $true
}

if ($needLogin) {
    Write-Host ""
    Write-Host "Please login GitHub in browser..." -ForegroundColor Cyan
    gh auth login -h github.com -p https -w
    if ($LASTEXITCODE -ne 0) { exit 1 }
}

Write-Host ""
Write-Host "=== GitHub Secrets ===" -ForegroundColor Green
Write-Host "Repo: $Repo"
Write-Host ""

Write-Host "COS bucket/region (press Enter for defaults)" -ForegroundColor DarkGray
$bucket = Read-Host "COS_BUCKET [kent-1426689525]"
if ([string]::IsNullOrWhiteSpace($bucket)) {
    $bucket = "kent-1426689525"
}

$region = Read-Host "COS_REGION [ap-chongqing]"
if ([string]::IsNullOrWhiteSpace($region)) {
    $region = "ap-chongqing"
}

Write-Host ""
Write-Host "Tencent API keys: https://console.cloud.tencent.com/cam/capi" -ForegroundColor Cyan
$secretId = Read-Host "TENCENT_CLOUD_SECRET_ID"
$secretKeySecure = Read-Host "TENCENT_CLOUD_SECRET_KEY" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secretKeySecure)
$secretKeyPlain = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)

if ([string]::IsNullOrWhiteSpace($secretId) -or [string]::IsNullOrWhiteSpace($secretKeyPlain)) {
    Write-Host "SecretId and SecretKey are required." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Writing secrets..." -ForegroundColor Yellow

gh secret set TENCENT_CLOUD_SECRET_ID --repo $Repo --body $secretId
if ($LASTEXITCODE -ne 0) { exit 1 }
gh secret set TENCENT_CLOUD_SECRET_KEY --repo $Repo --body $secretKeyPlain
if ($LASTEXITCODE -ne 0) { exit 1 }
gh secret set COS_BUCKET --repo $Repo --body $bucket
if ($LASTEXITCODE -ne 0) { exit 1 }
gh secret set COS_REGION --repo $Repo --body $region
if ($LASTEXITCODE -ne 0) { exit 1 }

$secretKeyPlain = $null

Write-Host ""
Write-Host "Done." -ForegroundColor Green
Write-Host "Next: https://github.com/$Repo/actions/workflows/deploy-tencent-cos.yml"
Write-Host "Click Run workflow."
Write-Host "Site: https://$bucket.cos-website.$region.myqcloud.com" -ForegroundColor Cyan
