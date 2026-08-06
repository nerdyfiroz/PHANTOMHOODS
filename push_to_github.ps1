Set-Location "D:\PHANTOMHOODS"

Write-Host "=== Step 1: git init ===" -ForegroundColor Cyan
git init

Write-Host "=== Step 2: Create images folder and move PNGs ===" -ForegroundColor Cyan
New-Item -ItemType Directory -Name "images" -Force | Out-Null
Get-ChildItem -Path "." -Filter "*.png" -File | ForEach-Object {
    Move-Item $_.FullName "images\$($_.Name)" -Force
    Write-Host "  Moved: $($_.Name) -> images\$($_.Name)"
}

Write-Host "=== Step 3: Set git identity ===" -ForegroundColor Cyan
git config user.email "admin@phantomhoods.xyz"
git config user.name "PHANTOMHOODS"

Write-Host "=== Step 4: git add all files ===" -ForegroundColor Cyan
git add .

Write-Host "=== Step 5: git commit ===" -ForegroundColor Cyan
git commit -m "Initial commit: PHANTOMHOODS NFT Collection with Admin Panel"

Write-Host "=== Step 6: Set remote origin ===" -ForegroundColor Cyan
git remote remove origin 2>$null
git remote add origin https://github.com/nerdyfiroz/PHANTOMHOODS.git

Write-Host "=== Step 7: Push to GitHub ===" -ForegroundColor Cyan
git branch -M main
git push -u origin main

Write-Host "=== Done! ===" -ForegroundColor Green
