#!/usr/bin/env bash
# ============================================================================
# Lirik CMS — VPS Installer (Ubuntu / Debian)
#
# Penggunaan dari folder project (setelah git clone / unzip):
#   sudo bash scripts/install.sh
#
# Atau remote one-liner (ganti URL repo Anda):
#   curl -fsSL https://raw.githubusercontent.com/USER/REPO/main/scripts/install.sh | sudo bash
#
# Yang dilakukan:
#   1. Pasang Node.js 20, pnpm, PostgreSQL (bila belum ada)
#   2. Buat database + user dengan password acak
#   3. Generate file .env
#   4. pnpm install + drizzle push + build api & web
#   5. Pasang PM2 dan start dua proses (lirik-api, lirik-web)
#   6. (Opsional) Pasang nginx reverse proxy + sertifikat Let's Encrypt
# ============================================================================

set -euo pipefail

# ---------- helpers ----------
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'
log()  { echo -e "${BLUE}[lirik]${NC} $*"; }
ok()   { echo -e "${GREEN}[ok]${NC}    $*"; }
warn() { echo -e "${YELLOW}[warn]${NC}  $*"; }
err()  { echo -e "${RED}[err]${NC}   $*" >&2; }

require_root() {
  if [[ $EUID -ne 0 ]]; then
    err "Skrip ini perlu dijalankan dengan sudo. Coba: sudo bash $0"
    exit 1
  fi
}

PROJECT_DIR="${PROJECT_DIR:-$(pwd)}"
APP_USER="${APP_USER:-lirik}"
DB_NAME="${DB_NAME:-lirik_cms}"
DB_USER="${DB_USER:-lirik_cms}"
DB_PASS="${DB_PASS:-}"
PORT_API="${PORT_API:-8080}"
PORT_WEB="${PORT_WEB:-3000}"
DOMAIN="${DOMAIN:-}"
INSTALL_NGINX="${INSTALL_NGINX:-no}"
INSTALL_SSL="${INSTALL_SSL:-no}"
EMAIL="${EMAIL:-}"

usage() {
  cat <<EOF
Lirik CMS Installer

Variabel lingkungan opsional:
  PROJECT_DIR     Folder project (default: \$(pwd))
  DB_NAME         Nama database  (default: lirik_cms)
  DB_USER         User database  (default: lirik_cms)
  DB_PASS         Password DB    (default: random 32 karakter)
  PORT_API        Port API       (default: 8080)
  PORT_WEB        Port Web       (default: 3000)
  DOMAIN          Domain (opsional, untuk nginx + SSL)
  INSTALL_NGINX   yes|no  (default: no)
  INSTALL_SSL     yes|no  (default: no, butuh DOMAIN + EMAIL)
  EMAIL           Email untuk Let's Encrypt

Contoh non-interaktif:
  sudo DOMAIN=lirik.contoh.com EMAIL=admin@contoh.com \\
    INSTALL_NGINX=yes INSTALL_SSL=yes bash scripts/install.sh
EOF
}

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then usage; exit 0; fi

require_root

cd "$PROJECT_DIR"
if [[ ! -f "pnpm-workspace.yaml" ]]; then
  err "pnpm-workspace.yaml tidak ditemukan di $PROJECT_DIR. Jalankan dari root project."
  exit 1
fi

# ---------- 1) sistem dependensi ----------
log "Update apt cache..."
apt-get update -qq

log "Memastikan paket dasar terpasang..."
apt-get install -y -qq curl ca-certificates gnupg lsb-release openssl ufw build-essential

# Node.js 20
if ! command -v node >/dev/null 2>&1 || [[ "$(node -v)" != v20* ]]; then
  log "Memasang Node.js 20..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y -qq nodejs
  ok "Node $(node -v) terpasang"
else
  ok "Node $(node -v) sudah ada"
fi

# pnpm
if ! command -v pnpm >/dev/null 2>&1; then
  log "Memasang pnpm..."
  npm install -g pnpm@9 >/dev/null
  ok "pnpm $(pnpm -v) terpasang"
else
  ok "pnpm $(pnpm -v) sudah ada"
fi

# PM2
if ! command -v pm2 >/dev/null 2>&1; then
  log "Memasang PM2..."
  npm install -g pm2 >/dev/null
  ok "PM2 $(pm2 -v) terpasang"
else
  ok "PM2 $(pm2 -v) sudah ada"
fi

# PostgreSQL
if ! command -v psql >/dev/null 2>&1; then
  log "Memasang PostgreSQL..."
  apt-get install -y -qq postgresql postgresql-contrib
  systemctl enable --now postgresql
  ok "PostgreSQL terpasang"
else
  ok "PostgreSQL sudah ada"
fi

# ---------- 2) database ----------
log "Menyiapkan database '$DB_NAME' dan user '$DB_USER'..."
if [[ -z "$DB_PASS" ]]; then
  DB_PASS="$(openssl rand -base64 24 | tr -d '/+=' | head -c 32)"
  ok "Password DB di-generate otomatis"
fi

USER_EXISTS=$(sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='$DB_USER'" || true)
if [[ "$USER_EXISTS" != "1" ]]; then
  sudo -u postgres psql -v ON_ERROR_STOP=1 \
    -c "CREATE USER \"$DB_USER\" WITH PASSWORD '$DB_PASS';"
  ok "User DB '$DB_USER' dibuat"
else
  sudo -u postgres psql -c "ALTER USER \"$DB_USER\" WITH PASSWORD '$DB_PASS';" >/dev/null
  warn "User DB '$DB_USER' sudah ada — password di-reset"
fi

DB_EXISTS=$(sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME'" || true)
if [[ "$DB_EXISTS" != "1" ]]; then
  sudo -u postgres createdb -O "$DB_USER" "$DB_NAME"
  ok "Database '$DB_NAME' dibuat"
else
  ok "Database '$DB_NAME' sudah ada"
fi

sudo -u postgres psql -d "$DB_NAME" \
  -c "GRANT ALL PRIVILEGES ON SCHEMA public TO \"$DB_USER\";" >/dev/null

DATABASE_URL="postgres://${DB_USER}:${DB_PASS}@127.0.0.1:5432/${DB_NAME}"

# ---------- 3) .env ----------
ENV_FILE="$PROJECT_DIR/.env"
if [[ -f "$ENV_FILE" ]]; then
  warn ".env sudah ada — di-backup ke .env.bak.$(date +%s)"
  cp "$ENV_FILE" "$ENV_FILE.bak.$(date +%s)"
fi

SESSION_SECRET="$(openssl rand -hex 32)"

cat > "$ENV_FILE" <<EOF
# === Database ===
DATABASE_URL=$DATABASE_URL

# === Server ===
NODE_ENV=production
SESSION_SECRET=$SESSION_SECRET

# Port internal (tidak terekspos langsung kalau pakai nginx)
PORT_API=$PORT_API
PORT_WEB=$PORT_WEB

# === Auth ===
# Login admin pakai password sederhana. Setelah server hidup, buka /admin/setup
# untuk membuat password admin pertama kali.
# SESSION_SECRET di atas dipakai untuk menandatangani cookie sesi.

# === OpenAI — bisa juga diisi dari panel Admin > API Keys ===
AI_INTEGRATIONS_OPENAI_BASE_URL=https://api.openai.com/v1
AI_INTEGRATIONS_OPENAI_API_KEY=
EOF

chmod 600 "$ENV_FILE"
ok ".env dibuat di $ENV_FILE (permission 600)"

# ---------- 4) build ----------
log "Memasang dependensi (pnpm install)..."
sudo -u "$(stat -c '%U' "$PROJECT_DIR")" -E env "PATH=$PATH" pnpm install --frozen-lockfile=false

log "Push schema ke database (drizzle)..."
set -a; source "$ENV_FILE"; set +a
sudo -u "$(stat -c '%U' "$PROJECT_DIR")" -E env "PATH=$PATH" "DATABASE_URL=$DATABASE_URL" \
  pnpm --filter @workspace/db run push-force

log "Build API + Web..."
sudo -u "$(stat -c '%U' "$PROJECT_DIR")" -E env "PATH=$PATH" \
  pnpm --filter @workspace/api-spec run codegen
sudo -u "$(stat -c '%U' "$PROJECT_DIR")" -E env "PATH=$PATH" \
  pnpm --filter @workspace/api-server run build
sudo -u "$(stat -c '%U' "$PROJECT_DIR")" -E env "PATH=$PATH" \
  pnpm --filter @workspace/lirik-cms run build

ok "Build selesai"

# ---------- 5) PM2 ----------
log "Membuat ecosystem.config.cjs untuk PM2..."

cat > "$PROJECT_DIR/ecosystem.config.cjs" <<EOF
module.exports = {
  apps: [
    {
      name: "lirik-api",
      cwd: "$PROJECT_DIR/artifacts/api-server",
      script: "node",
      args: "dist/index.js",
      env: {
        NODE_ENV: "production",
        PORT: "$PORT_API",
        DATABASE_URL: process.env.DATABASE_URL,
      },
      env_file: "$ENV_FILE",
      max_memory_restart: "512M",
      time: true,
    },
    {
      name: "lirik-web",
      cwd: "$PROJECT_DIR/artifacts/lirik-cms",
      script: "npx",
      args: "serve -s dist/public -l $PORT_WEB",
      max_memory_restart: "256M",
      time: true,
    },
  ],
};
EOF

# pasang `serve` global untuk static SPA
if ! command -v serve >/dev/null 2>&1; then
  npm install -g serve >/dev/null
fi

log "(Re)start PM2 services..."
sudo -u "$(stat -c '%U' "$PROJECT_DIR")" -E env "PATH=$PATH" \
  pm2 startOrRestart "$PROJECT_DIR/ecosystem.config.cjs" --update-env
sudo -u "$(stat -c '%U' "$PROJECT_DIR")" -E env "PATH=$PATH" pm2 save

# pastikan PM2 auto-start saat reboot
PM2_USER="$(stat -c '%U' "$PROJECT_DIR")"
env "PATH=$PATH" pm2 startup systemd -u "$PM2_USER" --hp "/home/$PM2_USER" >/dev/null 2>&1 || true

ok "PM2 aktif (lirik-api di :$PORT_API, lirik-web di :$PORT_WEB)"

# ---------- 6) nginx + SSL (opsional) ----------
if [[ "$INSTALL_NGINX" == "yes" && -n "$DOMAIN" ]]; then
  log "Memasang nginx untuk domain $DOMAIN..."
  apt-get install -y -qq nginx

  NGINX_CONF="/etc/nginx/sites-available/lirik-$DOMAIN.conf"
  cat > "$NGINX_CONF" <<EOF
server {
  listen 80;
  server_name $DOMAIN;

  client_max_body_size 20M;

  location /api/ {
    proxy_pass http://127.0.0.1:$PORT_API;
    proxy_http_version 1.1;
    proxy_set_header Host \$host;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
  }

  location / {
    proxy_pass http://127.0.0.1:$PORT_WEB;
    proxy_http_version 1.1;
    proxy_set_header Host \$host;
    proxy_set_header X-Real-IP \$remote_addr;
    proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto \$scheme;
  }
}
EOF
  ln -sf "$NGINX_CONF" "/etc/nginx/sites-enabled/lirik-$DOMAIN.conf"
  nginx -t && systemctl reload nginx
  ok "nginx aktif untuk $DOMAIN"

  if [[ "$INSTALL_SSL" == "yes" && -n "$EMAIL" ]]; then
    log "Memasang sertifikat Let's Encrypt..."
    apt-get install -y -qq certbot python3-certbot-nginx
    certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos -m "$EMAIL" --redirect
    ok "HTTPS aktif untuk $DOMAIN"
  fi

  # buka firewall
  ufw allow 'Nginx Full' >/dev/null 2>&1 || true
fi

# ---------- selesai ----------
echo
echo "================================================================"
ok "Instalasi selesai"
echo "================================================================"
cat <<EOF

  URL Internal:
    API : http://127.0.0.1:$PORT_API/api
    Web : http://127.0.0.1:$PORT_WEB
$( [[ -n "$DOMAIN" ]] && echo "  URL Publik   : http${INSTALL_SSL:+s}://$DOMAIN" )

  Database:
    DATABASE_URL=$DATABASE_URL
    (sudah disimpan di .env)

  Langkah berikutnya:
    1. Buka panel Admin di /admin (akan diarahkan ke /admin/setup)
    2. Buat password admin pertama (min 8 karakter)
    3. Masuk ke menu Pengaturan > API Keys, isi kunci OpenAI lalu Simpan
    4. Ganti password kapan saja di Pengaturan > Akun

  Perintah PM2 berguna:
    pm2 status
    pm2 logs lirik-api
    pm2 logs lirik-web
    pm2 restart lirik-api lirik-web

EOF
