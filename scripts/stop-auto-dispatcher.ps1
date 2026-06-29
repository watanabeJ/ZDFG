# Stop background auto-dispatcher (session guard mode must not run both).
Get-CimInstance Win32_Process -Filter "name='python.exe'" |
  Where-Object { $_.CommandLine -match 'agentchatbus-dispatcher.py' } |
  ForEach-Object {
    Write-Host "Stopping dispatcher PID $($_.ProcessId)"
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
  }
Write-Host "Done. Session guard: role Cursor chats execute; PM router (--pm-only) only @mentions."
