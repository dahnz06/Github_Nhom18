@echo off
title NOVA TECH 3D - He thong Quan tri Cong ty Truyen thong
echo Dang khoi dong may chu cuc bo tai http://localhost:4173 ...
start "" http://localhost:4173
python -m http.server 4173
pause
