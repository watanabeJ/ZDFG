# 在 Cursor 集成终端前台运行 AgentChatBus（关闭终端即停止服务）
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
Write-Host "AgentChatBus HTTP -> http://127.0.0.1:39765/" -ForegroundColor Cyan
Write-Host "按 Ctrl+C 停止" -ForegroundColor Yellow
$env:PYTHONIOENCODING = "utf-8"
agentchatbus --host 127.0.0.1 --port 39765
