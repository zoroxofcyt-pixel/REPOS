@echo off
title SITE NO CELULAR - CLOUDFLARE
cd "C:\Users\Administrator\Desktop\meu-bot-farm\src\manager\dashboard\public"
.\cloudflared tunnel --protocol http2 --url http://localhost:3000
pause