# Sync to GitHub
# This script will attempt to push all local changes to your GitHub repository.

$REPO_URL = "https://github.com/levistar69/testing-.git"

function Check-Git {
    if (Get-Command git -ErrorAction SilentlyContinue) {
        return $true
    } else {
        Write-Host "❌ Git is not installed or not in your system PATH." -ForegroundColor Red
        Write-Host "To automate syncing, please download and install Git from: https://git-scm.com/"
        Write-Host "Once installed, restart Antigravity/VS Code and try again."
        return $false
    }
}

if (!(Check-Git)) {
    exit
}

if (!(Test-Path .git)) {
    Write-Host "🚀 Initializing local Git repository..." -ForegroundColor Cyan
    git init
    git remote add origin $REPO_URL
    git branch -M main
}

Write-Host "🔄 Syncing changes to GitHub..." -ForegroundColor Yellow
git add .
git commit -m "Auto-sync from Antigravity: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
git push -u origin main

Write-Host "✅ Sync complete! Your changes are now on GitHub Pages." -ForegroundColor Green
