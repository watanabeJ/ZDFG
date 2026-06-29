# One-click start: HTTP + heartbeat + PM router (session-guard group chat stack)
$ErrorActionPreference = "Continue"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root
$py = "python"
$thread = "frontend-debate-vs-reference"

function Test-PortUp {
    try {
        $null = Invoke-WebRequest -Uri "http://127.0.0.1:39765/" -TimeoutSec 2 -UseBasicParsing -ErrorAction Stop
        return $true
    } catch { return $false }
}

function Start-IfNotRunning([string]$Pattern, [string]$Label, [string]$Exe, [string[]]$ArgList) {
    $running = Get-CimInstance Win32_Process -Filter "name='python.exe'" -ErrorAction SilentlyContinue |
        Where-Object { $_.CommandLine -match $Pattern }
    if ($running) {
        Write-Host "[skip] $Label already running (PID $($running.ProcessId))" -ForegroundColor Green
        return
    }
    Start-Process -FilePath $Exe -ArgumentList $ArgList -WorkingDirectory $Root -WindowStyle Minimized
    Write-Host "[start] $Label" -ForegroundColor Cyan
}

Write-Host "=== AgentChatBus group chat stack ===" -ForegroundColor White

if (-not (Test-PortUp)) {
    Write-Host "[start] HTTP server :39765" -ForegroundColor Cyan
    Start-Process -FilePath "agentchatbus" -ArgumentList "--host","127.0.0.1","--port","39765" -WorkingDirectory $Root -WindowStyle Minimized
    $deadline = (Get-Date).AddSeconds(15)
    while ((Get-Date) -lt $deadline) {
        Start-Sleep -Seconds 1
        if (Test-PortUp) { break }
    }
    if (-not (Test-PortUp)) {
        Write-Host "[FAIL] HTTP did not start. Run: agentchatbus --host 127.0.0.1 --port 39765" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "[ok] HTTP :39765" -ForegroundColor Green
}

Start-IfNotRunning "agentchatbus-keepalive.py" "heartbeat keepalive" $py @("scripts/agentchatbus-keepalive.py")
Start-Sleep -Seconds 1
Start-IfNotRunning "agentchatbus-dispatcher.py.*--pm-only" "PM router (--pm-only)" $py @(
    "-u", "scripts/agentchatbus-dispatcher.py", "--thread", $thread, "--pm-only"
)

Start-Sleep -Seconds 2
& $py scripts/diagnose-group-chat.py 2>$null | Out-File -Encoding utf8 ".agentchatbus/last-diagnostic.txt"
Write-Host ""
Write-Host "Done. Open Web: http://127.0.0.1:39765/" -ForegroundColor Green
Write-Host "Paste role prompts: scripts/role-session-guard-prompts.md (5 worker sessions)" -ForegroundColor Yellow
Write-Host "Report: .agentchatbus/group-chat-diagnostic.md" -ForegroundColor Gray
