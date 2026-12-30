# check.ps1: the ONE command that runs every check for this project.
# Agents run this instead of assembling commands. Fill in the Step lines, then delete the two TODO lines.
$ErrorActionPreference = "Continue"
$script:failed = $false

function Step([string]$Name, [scriptblock]$Cmd) {
  Write-Host "== $Name"
  $global:LASTEXITCODE = 0
  & $Cmd
  if ($LASTEXITCODE -ne 0) { Write-Host "FAILED: $Name"; $script:failed = $true }
}

Step "backend tests" { python -m pytest tests -q }
Step "frontend tests" { npm --prefix frontend test }
Step "frontend build" { npm --prefix frontend run build }

if ($script:failed) { Write-Host "CHECKS FAILED"; exit 1 }
Write-Host "ALL CHECKS PASSED"
