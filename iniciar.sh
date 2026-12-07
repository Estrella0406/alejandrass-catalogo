#!/usr/bin/env bash
set -e

cd "$(dirname "$0")"

IP_LOCAL=$(ip route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="src") print $(i+1)}' || hostname -I | awk '{print $1}')

echo ""
echo "================================================="
echo "  ALEJANDRA'S FASHION STORE - Servidor Local"
echo "================================================="
echo "  PC:       http://localhost:4321"
if [ -n "$IP_LOCAL" ]; then
  echo "  Celular:  http://${IP_LOCAL}:4321"
fi
echo "  Admin:    http://localhost:4321/admin"
echo "  Detener:  Ctrl + C"
echo "================================================="
echo ""

docker rm -f alejandrass-dev >/dev/null 2>&1 || true

exec docker run --rm -it \
  --name alejandrass-dev \
  -v "$PWD":/app:Z \
  -w /app \
  -p 4321:4321 \
  node:22-alpine \
  npm run dev -- --host 0.0.0.0

