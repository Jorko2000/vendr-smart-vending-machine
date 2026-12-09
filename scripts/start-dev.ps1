$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

Write-Host "Starting DXC Smart Vending Machine from $root" -ForegroundColor Cyan
Write-Host "This script opens one PowerShell window per service. Close those windows to stop local development." -ForegroundColor DarkGray

$services = @(
    @{ Name = 'Mock catalogue · 8101'; Dir = 'catalog-mock'; Command = 'if (!(Test-Path .venv)) { python -m venv .venv }; .\.venv\Scripts\python.exe -m pip install -r requirements.txt; .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8101' },
    @{ Name = 'Spring Boot API · 8280'; Dir = 'backend'; Command = 'mvn spring-boot:run' },
    @{ Name = 'React customer app · 5273'; Dir = 'frontend'; Command = 'npm install; npm run dev' },
    @{ Name = 'Angular operations · 4300'; Dir = 'admin'; Command = 'npm install; npm start' }
)

foreach ($service in $services) {
    $path = Join-Path $root $service.Dir
    $command = "Set-Location '$path'; $($service.Command)"
    Start-Process powershell.exe -ArgumentList @('-NoExit', '-ExecutionPolicy', 'Bypass', '-Command', $command) -WindowStyle Normal
    Start-Sleep -Milliseconds 500
}

Write-Host "`nServices launched. Wait until each terminal reports that it is ready, then open:" -ForegroundColor Green
Write-Host '  Customer app : http://localhost:5273'
Write-Host '  Angular ops  : http://localhost:4300'
Write-Host '  Spring API   : http://localhost:8280/swagger-ui.html'
Write-Host '  Mock API     : http://localhost:8101/docs'
