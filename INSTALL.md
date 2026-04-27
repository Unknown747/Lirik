# Lirik CMS — Panduan Install di VPS

Dokumen ini menjelaskan cara memasang **Lirik CMS** di VPS sendiri (Ubuntu 22.04 / 24.04 atau Debian 12).
Ada **dua jalur**: instalasi otomatis (1 perintah) dan instalasi manual.

> **Install di Windows (XAMPP)?** Lihat [INSTALL-XAMPP.md](./INSTALL-XAMPP.md)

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

1. Buka `https://domain-anda.com/admin` — pertama kali Anda akan diarahkan ke `/admin/setup` untuk membuat password admin.
2. Setelah masuk, buka menu **Pengaturan → API Keys**.
3. Isi sesuai kebutuhan:
   - **OpenAI API Key** (mulai `sk-...`) — untuk fitur Generate Lirik & Cover AI. Daftar di https://platform.openai.com
   - **OpenAI Base URL** — kosongkan untuk default, atau isi endpoint kompatibel (Azure, OpenRouter, dll).
   - **Genius Client Access Token** — untuk fitur Cari Lirik dari Genius. Daftar gratis di https://genius.com/api-clients
   - **Musixmatch API Key** — sumber lirik kedua. Daftar gratis di https://developer.musixmatch.com
4. Klik **Simpan Pengaturan**.

> Fitur **Cari Lirik** dan **Impor Massal** mode Sumber Eksternal tetap berfungsi tanpa API key Genius/Musixmatch menggunakan sumber fallback gratis (lyrics.ovh).

> **Login admin (first-boot):** Setelah server hidup, buka `https://lirik.example.com/admin` di browser. Anda akan otomatis dialihkan ke halaman **Setup** untuk membuat password admin pertama kali. Setelah itu, password disimpan terenkripsi (scrypt) di database. Untuk mengganti password, buka **Pengaturan → Akun**.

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

# Login admin pakai password sederhana — buat di /admin/setup setelah server hidup.
# Kunci OpenAI bisa dikosongkan dan diisi belakangan dari Admin > API Keys.
AI_INTEGRATIONS_OPENAI_BASE_URL=https://api.openai.com/v1
AI_INTEGRATIONS_OPENAI_API_KEY=sk-xxx
```

---

## 6. Troubleshooting

| Gejala                                  | Kemungkinan penyebab + solusi                                                                                           |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `pm2 status` menunjukkan errored        | Cek `pm2 logs lirik-api` — biasanya `DATABASE_URL` salah atau Postgres belum jalan (`systemctl status postgresql`).     |
| Login admin balik ke halaman login terus | Cookie sesi tidak terkirim — pastikan domain web & API sama (atau gunakan reverse-proxy yang me-rewrite path `/api`). Cek juga bahwa `SESSION_SECRET` di `.env` tidak kosong. |
| Lupa password admin                     | Hapus baris `auth` di tabel `settings` (kolom `value` JSON), lalu buka `/admin` lagi → Anda akan diarahkan ke halaman setup untuk membuat password baru. |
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
