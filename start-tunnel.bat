@echo off
echo Starting Cloudflare Tunnel for Online IDE...
echo Your public HTTPS tunnel will be created below.
.\cloudflared.exe tunnel --url http://localhost:5173
pause
