@echo off
echo =========================================
echo Initializing Git and Pushing to GitHub...
echo =========================================

echo 1. Initializing Git repository...
git init

echo 2. Adding files (ignoring node_modules)...
git add .

echo 3. Committing files...
git commit -m "Initial commit for AI Resume Builder"

echo 4. Setting branch to main...
git branch -M main

echo 5. Setting GitHub remote URL...
git remote add origin https://github.com/pratikagre/AI-Resume-Builder.git
git remote set-url origin https://github.com/pratikagre/AI-Resume-Builder.git

echo 6. Pushing to GitHub...
git push -u origin main

echo =========================================
echo Done! Code pushed to GitHub! 
echo =========================================
pause
