@echo off
REM AlustarsCRM Docker 服务启动脚本（包含 cloudflared）
cd /d D:\AlustarsCRM
docker-compose -f docker-compose.prod.yml --profile with-tunnel --env-file .env.production up -d
