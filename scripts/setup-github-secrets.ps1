# 一键配置 GitHub Actions Secrets（腾讯云 COS 自动部署）
# 用法：在 PowerShell 中执行
#   cd "e:\项目\制度法规系统"
#   .\scripts\setup-github-secrets.ps1

$ErrorActionPreference = "Stop"
$Repo = "kent12306/ken"

function Ensure-Gh {
  if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
    Write-Host "正在安装 GitHub CLI..." -ForegroundColor Yellow
    winget install --id GitHub.cli -e --accept-source-agreements --accept-package-agreements | Out-Null
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
  }
  $auth = gh auth status 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "请先登录 GitHub（浏览器会打开，按提示完成授权）" -ForegroundColor Cyan
    gh auth login -h github.com -p https -w
  }
}

Write-Host "=== GitHub Secrets 配置向导 ===" -ForegroundColor Green
Write-Host "仓库: $Repo"
Write-Host ""

Ensure-Gh

Write-Host "桶名与地域已根据你的 COS 配置预填，直接回车即可。" -ForegroundColor DarkGray
$bucket = Read-Host "COS_BUCKET [kent-1426689525]"
if ([string]::IsNullOrWhiteSpace($bucket)) { $bucket = "kent-1426689525" }

$region = Read-Host "COS_REGION [ap-chongqing]"
if ([string]::IsNullOrWhiteSpace($region)) { $region = "ap-chongqing" }

Write-Host ""
Write-Host "请到腾讯云控制台复制 API 密钥：https://console.cloud.tencent.com/cam/capi" -ForegroundColor Cyan
$secretId = Read-Host "TENCENT_CLOUD_SECRET_ID"
$secretKey = Read-Host "TENCENT_CLOUD_SECRET_KEY" -AsSecureString
$secretKeyPlain = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
  [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secretKey)
)

if ([string]::IsNullOrWhiteSpace($secretId) -or [string]::IsNullOrWhiteSpace($secretKeyPlain)) {
  Write-Host "SecretId / SecretKey 不能为空" -ForegroundColor Red
  exit 1
}

Write-Host ""
Write-Host "正在写入 GitHub Secrets..." -ForegroundColor Yellow

gh secret set TENCENT_CLOUD_SECRET_ID --repo $Repo --body $secretId
gh secret set TENCENT_CLOUD_SECRET_KEY --repo $Repo --body $secretKeyPlain
gh secret set COS_BUCKET --repo $Repo --body $bucket
gh secret set COS_REGION --repo $Repo --body $region

$secretKeyPlain = $null

Write-Host ""
Write-Host "Secrets 配置完成！" -ForegroundColor Green
Write-Host "下一步：打开 https://github.com/$Repo/actions/workflows/deploy-tencent-cos.yml"
Write-Host "点击 Run workflow 触发首次部署。"
Write-Host "部署成功后访问："
Write-Host "https://$bucket.cos-website.$region.myqcloud.com" -ForegroundColor Cyan
