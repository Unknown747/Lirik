# Lirik CMS — Panduan Install di VPS

Dokumen ini menjelaskan cara memasang **Lirik CMS** di VPS sendiri (Ubuntu 22.04 / 24.04 atau Debian 12).
Ada **dua jalur**: instalasi otomatis (1 perintah) dan instalasi manual.

---

## 1. Persiapan VPS

Spesifikasi minimum:

| Komponen   | Minimum                   | Disarankan                |
| ---------- | ------------------------- | ------------------------- |
| OS         | Ubuntu 22.04 / Debian 12  | Ubuntu 24.04 LTS          |
| RAM        | 1 GB                      | 2 GB                      |
| CPU        | 1 vCPU                    | 2 vCPU                    |
| Disk       | 10 GB                     | 20 GB SSD                 |
| Akses      | root / user dengan sudo   | user non-root + sudo      |

Pastikan:

1. Anda bisa SSH ke VPS sebagai root atau user dengan akses `sudo`.
2. Domain (opsional) sudah diarahkan A-record ke IP VPS bila ingin dipakai.
3. Port `80` dan `443` terbuka di firewall provider (DigitalOcean / Hetzner / Vultr / dll).

---

## 2. Instalasi Otomatis (2 langkah)

### Langkah 1 — Upload project ke VPS

Pilih salah satu cara:

**A. Lewat git (kalau project sudah di GitHub/GitLab):**
```bash
sudo apt-get update && sudo apt-get install -y git
cd /opt
sudo git clone https://github.com/USER/REPO.git lirik-cms
sudo chown -R $USER:$USER /opt/lirik-cms
cd /opt/lirik-cms
```

**B. Lewat scp (kalau project di komputer lokal):**
```bash
# dari komputer lokal
scp -r ./lirik-cms user@IP_VPS:/opt/lirik-cms

# di VPS
ssh user@IP_VPS
cd /opt/lirik-cms
```

### Langkah 2 — Jalankan installer

```bash
sudo bash scripts/install.sh
```

Selesai. Skrip akan otomatis:

1. Memasang Node.js 20, pnpm, PostgreSQL, dan PM2 (jika belum ada).
2. Membuat database `lirik_cms` + user dengan password acak.
3. Menulis file `.env` (permission 600).
4. Install dependensi, push schema, dan build API + Web.
5. Menjalankan dua proses PM2: `lirik-api` (port 8080) dan `lirik-web` (port 3000).
6. Mengaktifkan auto-start saat reboot.

#### Dengan domain + HTTPS otomatis

```bash
sudo DOMAIN=lirik.contoh.com EMAIL=admin@contoh.com \
     INSTALL_NGINX=yes INSTALL_SSL=yes \
     bash scripts/install.sh
```

Setelah selesai, situs siap di `https://lirik.contoh.com`.

#### Variabel yang bisa di-override

| Var             | Default     | Keterangan                          |
| --------------- | ----------- | ----------------------------------- |
| `DB_NAME`       | `lirik_cms` | Nama database                       |
| `DB_USER`       | `lirik_cms` | User database                       |
| `DB_PASS`       | random 32 ch | Password DB                        |
| `PORT_API`      | `8080`      | Port API server                     |
| `PORT_WEB`      | `3000`      | Port web server                     |
| `DOMAIN`        | (kosong)    | Domain untuk nginx                  |
| `INSTALL_NGINX` | `no`        | `yes` untuk pasang nginx reverse proxy |
| `INSTALL_SSL`   | `no`        | `yes` untuk Let's Encrypt SSL       |
| `EMAIL`         | (kosong)    | Email untuk Let's Encrypt           |

---

## 3. Konfigurasi API Keys lewat Panel Admin

Setelah instalasi, **semua kunci API bisa diatur langsung dari panel Admin**, tidak perlu edit file:

1. Buka `https://domain-anda.com/admin/login`
2. Login dengan akun Clerk Anda (sekali pakai env var dulu — lihat catatan di bawah).
3. Buka menu **Pengaturan → API Keys**.
4. Isi:
   - **OpenAI API Key** (mulai dengan `sk-...`) — langsung aktif tanpa restart.
   - **OpenAI Base URL** (kosongkan untuk default, atau isi Azure/OpenRouter).
   - **Clerk Publishable Key** dan **Clerk Secret Key**.
5. Klik **Simpan Pengaturan**.
6. Untuk perubahan **Clerk**, jalankan restart sekali agar middleware auth ter-mount ulang:
   ```bash
   pm2 restart lirik-api
   ```

> **Catatan first-boot:** Karena Clerk dipakai untuk login, Anda butuh sekali set `CLERK_PUBLISHABLE_KEY` dan `CLERK_SECRET_KEY` di file `.env` agar bisa login pertama kali. Setelah itu semua kunci bisa dikelola dari panel.

Kunci di database **disimpan terenkripsi-as-stored** dan **dimasking** saat dikirim balik ke browser (`sk_test_...abcd`). Menyimpan ulang form tanpa mengubah field bertopeng tidak akan menimpa nilai aslinya.

---

## 4. Manajemen sehari-hari

### Cek status
```bash
pm2 status
pm2 logs lirik-api
pm2 logs lirik-web
```

### Restart setelah update kode
```bash
cd /opt/lirik-cms
git pull
pnpm install
pnpm --filter @workspace/db run push-force      # kalau ada perubahan schema
pnpm --filter @workspace/api-server run build
pnpm --filter @workspace/lirik-cms run build
pm2 restart lirik-api lirik-web
```

### Backup database
```bash
sudo -u postgres pg_dump lirik_cms | gzip > /backup/lirik_cms-$(date +%F).sql.gz
```

### Restore
```bash
gunzip -c /backup/lirik_cms-2026-01-15.sql.gz | sudo -u postgres psql lirik_cms
```

---

## 5. Instalasi Manual (kalau tidak mau pakai installer)

```bash
# 1) Sistem dependensi
sudo apt-get update
sudo apt-get install -y curl ca-certificates postgresql postgresql-contrib

curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pnpm@9 pm2 serve

# 2) Database
sudo -u postgres psql <<'SQL'
CREATE USER lirik_cms WITH PASSWORD 'GANTI_PASSWORD_KUAT';
CREATE DATABASE lirik_cms OWNER lirik_cms;
GRANT ALL PRIVILEGES ON SCHEMA public TO lirik_cms;
SQL

# 3) .env
cd /opt/lirik-cms
cp .env.example .env   # atau buat manual sesuai bagian (3) di bawah
nano .env

# 4) Build
pnpm install
pnpm --filter @workspace/api-spec run codegen
pnpm --filter @workspace/db run push-force
pnpm --filter @workspace/api-server run build
pnpm --filter @workspace/lirik-cms run build

# 5) Start
PORT=8080 pm2 start "node dist/index.js" --name lirik-api --cwd artifacts/api-server
pm2 start "serve -s dist/public -l 3000" --name lirik-web --cwd artifacts/lirik-cms
pm2 save
pm2 startup    # ikuti perintah yang muncul
```

### Contoh isi `.env` minimum

```ini
DATABASE_URL=postgres://lirik_cms:PASSWORD@127.0.0.1:5432/lirik_cms
NODE_ENV=production
SESSION_SECRET=ganti_dengan_random_64_char

# Cukup diisi sekali untuk first-boot. Setelahnya kelola dari Admin > API Keys.
CLERK_PUBLISHABLE_KEY=pk_live_xxx
CLERK_SECRET_KEY=sk_live_xxx
VITE_CLERK_PUBLISHABLE_KEY=pk_live_xxx

AI_INTEGRATIONS_OPENAI_BASE_URL=https://api.openai.com/v1
AI_INTEGRATIONS_OPENAI_API_KEY=sk-xxx
```

---

## 6. Troubleshooting

| Gejala                                  | Kemungkinan penyebab + solusi                                                                                           |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `pm2 status` menunjukkan errored        | Cek `pm2 logs lirik-api` — biasanya `DATABASE_URL` salah atau Postgres belum jalan (`systemctl status postgresql`).     |
| Login admin balik ke halaman login terus | Clerk env belum ter-set saat boot. Isi `.env`, lalu `pm2 restart lirik-api`.                                            |
| AI generate gagal `401`                 | Kunci OpenAI salah/expired. Buka Admin → API Keys, isi ulang, klik Simpan.                                              |
| Site mati setelah reboot                | PM2 startup belum dipasang. Jalankan `pm2 startup systemd` lalu `pm2 save`.                                             |
| Port 80/443 tidak bisa diakses          | Cek firewall: `sudo ufw status` (di VPS) dan firewall di provider.                                                      |
| Schema lama setelah update              | `pnpm --filter @workspace/db run push-force` lalu `pm2 restart lirik-api`.                                              |

---

## 7. Uninstall

```bash
pm2 delete lirik-api lirik-web
pm2 save
sudo -u postgres dropdb lirik_cms
sudo -u postgres dropuser lirik_cms
sudo rm -rf /opt/lirik-cms /etc/nginx/sites-enabled/lirik-*.conf
```
