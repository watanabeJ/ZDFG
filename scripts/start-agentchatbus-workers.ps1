# Start AgentChatBus keepalive + auto-dispatch workers.
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

$py = "python"
$thread = "frontend-debate-vs-reference"
$keyFile = Join-Path $Root ".agentchatbus\cursor-api-key"

Write-Host "Checking dependencies..."
& $py -m pip install -q -r (Join-Path $PSScriptRoot "requirements-workers.txt")

if (-not $env:CURSOR_API_KEY -and -not (Test-Path $keyFile)) {
    Write-Host ""
    Write-Host "No Cursor API Key — workers start in script mode." -ForegroundColor Yellow
    Write-Host "Run setup in another window: python scripts/setup-cursor-api-key.py" -ForegroundColor Yellow
    Start-Process $py -ArgumentList (Join-Path $PSScriptRoot "setup-cursor-api-key.py") -WorkingDirectory $Root
} elseif (Test-Path $keyFile) {
    $k = (Get-Content $keyFile -Raw).Trim()
    if ($k -match '^(crsr_|cursor_)') {
        Write-Host "CURSOR_API_KEY: configured (Cursor SDK agents enabled)" -ForegroundColor Green
    } else {
        Write-Host "WARNING: Key file exists but format invalid. Run setup-cursor-api-key.py" -ForegroundColor Yellow
    }
} else {
    Write-Host "CURSOR_API_KEY: configured via environment" -ForegroundColor Green
}

Write-Host "Starting AgentChatBus server (39765)..."
try {
    $ping = Invoke-WebRequest -Uri "http://127.0.0.1:39765/" -TimeoutSec 2 -UseBasicParsing -ErrorAction Stop
    Write-Host "AgentChatBus already running (HTTP $($ping.StatusCode))" -ForegroundColor Green
} catch {
    Start-Process -FilePath "agentchatbus" -ArgumentList "--host","127.0.0.1","--port","39765" -WindowStyle Minimized
    Start-Sleep -Seconds 3
    Write-Host "AgentChatBus server started" -ForegroundColor Green
}

Write-Host "Starting keepalive (heartbeats)..."
Start-Process -FilePath $py -ArgumentList "scripts/agentchatbus-keepalive.py" -WorkingDirectory $Root -WindowStyle Minimized

Start-Sleep -Seconds 2

Write-Host "Starting PM router (--pm-only)..."
Start-Process -FilePath $py -ArgumentList "-u","scripts/agentchatbus-dispatcher.py","--thread",$thread,"--pm-only" -WorkingDirectory $Root -WindowStyle Minimized

Write-Host "Session guard: PM auto-assign + worker Cursor sessions execute." -ForegroundColor Cyan
Write-Host "Worker prompts: scripts/role-session-guard-prompts.md" -ForegroundColor Cyan
Write-Host "Done. @mention roles on thread: $thread"
Write-Host ""
Write-Host "Tip: 在 Cursor 里用 终端 -> 运行任务 -> AgentChatBus: 全部启动" -ForegroundColor Cyan
Write-Host "     （会话驻守：只启 HTTP+心跳，不启后台派单）" -ForegroundColor Cyan
