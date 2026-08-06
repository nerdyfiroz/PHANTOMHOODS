#!/bin/bash
set -e

REPO_DIR="/mnt/d/PHANTOMHOODS"
REMOTE="https://github.com/nerdyfiroz/PHANTOMHOODS.git"

cd "$REPO_DIR"
echo "📂 Working in: $(pwd)"

# ── Move PNGs into images/ ──────────────────────────────
if ls *.png 2>/dev/null | grep -q .; then
  echo "📁 Creating images/ folder and moving PNGs..."
  mkdir -p images
  mv *.png images/
  echo "✅ Images moved."
else
  echo "ℹ️  No PNGs in root — already moved or none found."
fi

# ── Git init ─────────────────────────────────────────────
if [ ! -d ".git" ]; then
  echo "🔧 Initialising git..."
  git init
fi

git config user.email "admin@phantomhoods.xyz"
git config user.name  "PHANTOMHOODS"

# ── Stage & Commit ────────────────────────────────────────
echo "➕ Staging all files..."
git add .

echo "📝 Committing..."
git commit -m "Update: Admin fixes, mobile overlay & responsive layout, Unranked badges" || echo "(nothing to commit)"

# ── Remote & Push ─────────────────────────────────────────
echo "🔗 Setting remote..."
git remote remove origin 2>/dev/null || true
git remote add origin "$REMOTE"

echo "🚀 Pushing to GitHub..."
git branch -M main
git push -u origin main

echo ""
echo "🎉 SUCCESS! All changes pushed to https://github.com/nerdyfiroz/PHANTOMHOODS"
