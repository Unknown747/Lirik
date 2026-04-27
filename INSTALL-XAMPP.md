# Lirik CMS — Panduan Install di Windows (XAMPP)

Dokumen ini menjelaskan cara menjalankan **Lirik CMS** di komputer Windows menggunakan XAMPP sebagai web server.

> **Catatan penting:** Lirik CMS adalah aplikasi **Node.js + PostgreSQL**, bukan PHP. XAMPP digunakan di sini hanya sebagai **reverse proxy (Apache)** agar aplikasi bisa diakses lewat `localhost` port 80. PostgreSQL dipasang terpisah karena XAMPP hanya menyertakan MySQL/MariaDB.

---

## Komponen yang Dibutuhkan

| Komponen | Versi minimum | Unduh dari |
|---|---|---|
| Windows | 10 / 11 (64-bit) | — |
| Node.js | 20 LTS | https://nodejs.org/en/download |
| pnpm | 9+ | Dipasang otomatis setelah Node.js |
| PostgreSQL | 15+ | https://www.postgresql.org/download/windows/ |
| XAMPP | 8.2+ | https://www.apachefriends.org/download.html |

---

## Langkah 1 — Pasang Node.js

1. Buka https://nodejs.org/en/download dan unduh **Node.js 20 LTS** (Windows Installer `.msi`).
2. Jalankan installer, centang opsi **Add to PATH**.
3. Setelah selesai, buka **Command Prompt** dan verifikasi:
   ```cmd
   node -v
   npm -v
   ```
   Harus muncul versi masing-masing.

4. Pasang **pnpm**:
   ```cmd
   npm install -g pnpm
   pnpm -v
   ```

---

## Langkah 2 — Pasang PostgreSQL

1. Buka https://www.postgresql.org/download/windows/ dan unduh installer dari **EDB** (EnterpriseDB).
2. Jalankan installer:
   - Pilih direktori instalasi (biarkan default: `C:\Program Files\PostgreSQL\15`).
   - Centang komponen: **PostgreSQL Server**, **pgAdmin 4**, **Command Line Tools**.
   - Isi **password** untuk user `postgres` — **catat baik-baik**, akan dipakai nanti.
   - Port: biarkan default **5432**.
3. Selesai. PostgreSQL otomatis berjalan sebagai service Windows.

### Buat database untuk Lirik CMS

Buka **pgAdmin 4** (cari di Start Menu), lalu:

1. Klik kanan **Databases** → **Create** → **Database**.
2. Isi nama: `lirik_cms` → klik **Save**.

Atau lewat Command Prompt (SQL Shell):
```cmd
"C:\Program Files\PostgreSQL\15\bin\psql.exe" -U postgres
```
Lalu ketik:
```sql
CREATE DATABASE lirik_cms;
CREATE USER lirik_user WITH PASSWORD 'passwordanda';
GRANT ALL PRIVILEGES ON DATABASE lirik_cms TO lirik_user;
\q
```

---

## Langkah 3 — Unduh / Siapkan Project

**Opsi A — Dari Git (disarankan):**
```cmd
cd C:\
git clone https://github.com/USER/REPO.git lirik-cms
cd lirik-cms
```

**Opsi B — Dari file ZIP:**
1. Ekstrak ZIP project ke `C:\lirik-cms`.
2. Buka Command Prompt dan masuk ke folder tersebut:
   ```cmd
   cd C:\lirik-cms
   ```

---

## Langkah 4 — Buat File `.env`

Di folder project, buat file baru bernama `.env` (tanpa ekstensi lain). Isi dengan:

```env
# Database
DATABASE_URL=postgresql://lirik_user:passwordanda@localhost:5432/lirik_cms

# Session secret — ganti dengan string acak panjang minimal 32 karakter
SESSION_SECRET=ganti-ini-dengan-string-acak-minimal-32-karakter

# Port server (jangan diubah kecuali ada konflik)
PORT_API=8080
PORT_WEB=3000
```

> Ganti `passwordanda` dengan password PostgreSQL yang Anda buat di Langkah 2.

Untuk membuat `SESSION_SECRET` yang aman, jalankan di Command Prompt:
```cmd
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Salin output-nya ke nilai `SESSION_SECRET`.

---

## Langkah 5 — Install Dependensi dan Siapkan Database

Buka Command Prompt di folder project (`C:\lirik-cms`), lalu jalankan secara berurutan:

```cmd
rem Install semua dependensi
pnpm install

rem Push schema database (buat tabel)
pnpm --filter @workspace/db run push

rem Build API server
pnpm --filter @workspace/api-server run build

rem Build web frontend
pnpm --filter @workspace/lirik-cms run build
```

Proses ini memakan waktu 2–5 menit tergantung koneksi internet.

---

## Langkah 6 — Jalankan Aplikasi

Anda membutuhkan **dua jendela Command Prompt** yang berjalan bersamaan:

**Jendela 1 — API Server:**
```cmd
cd C:\lirik-cms
set PORT=8080
pnpm --filter @workspace/api-server run start
```

**Jendela 2 — Web Frontend:**
```cmd
cd C:\lirik-cms
set PORT=3000
set BASE_PATH=/
pnpm --filter @workspace/lirik-cms run serve
```

Setelah keduanya berjalan, buka browser dan akses: **http://localhost:3000**

---

## Langkah 7 — Konfigurasi XAMPP (Opsional, untuk akses lewat port 80)

Jika ingin mengakses aplikasi melalui `http://localhost` (port 80 standar) alih-alih `http://localhost:3000`, konfigurasi XAMPP Apache sebagai reverse proxy.

### 7a. Aktifkan modul proxy di Apache XAMPP

1. Buka **XAMPP Control Panel**, klik **Config** di baris Apache → **httpd.conf**.
2. Cari dan hapus tanda `#` (uncomment) pada baris-baris berikut:
   ```apache
   LoadModule proxy_module modules/mod_proxy.so
   LoadModule proxy_http_module modules/mod_proxy_http.so
   LoadModule proxy_wstunnel_module modules/mod_proxy_wstunnel.so
   ```
3. Simpan file.

### 7b. Tambah Virtual Host

Buka file `C:\xampp\apache\conf\extra\httpd-vhosts.conf`, tambahkan di bagian bawah:

```apache
<VirtualHost *:80>
    ServerName localhost

    # Teruskan semua request /api ke API Server (port 8080)
    ProxyPreserveHost On
    ProxyPass /api http://localhost:8080/api
    ProxyPassReverse /api http://localhost:8080/api

    # Teruskan semua request lainnya ke Web Frontend (port 3000)
    ProxyPass / http://localhost:3000/
    ProxyPassReverse / http://localhost:3000/
</VirtualHost>
```

### 7c. Aktifkan httpd-vhosts

Buka `C:\xampp\apache\conf\httpd.conf`, pastikan baris berikut **tidak** dikomentari:
```apache
Include conf/extra/httpd-vhosts.conf
```

### 7d. Restart Apache XAMPP

Di XAMPP Control Panel, klik **Stop** lalu **Start** pada Apache.

Sekarang akses **http://localhost** langsung tanpa nomor port.

---

## Langkah 8 — Setup Admin Pertama Kali

1. Buka browser, akses `http://localhost/admin` (atau `http://localhost:3000/admin`).
2. Anda akan diarahkan otomatis ke halaman **Setup**.
3. Buat password admin Anda.
4. Setelah masuk, buka **Pengaturan → API Keys** untuk mengisi:
   - **OpenAI API Key** (untuk fitur Generate Lirik & Cover AI)
   - **Genius Client Access Token** (untuk Cari Lirik dari Genius)
   - **Musixmatch API Key** (untuk sumber lirik kedua)

---

## Menjalankan Otomatis Saat Windows Menyala

Agar tidak perlu buka dua Command Prompt manual setiap kali, gunakan **PM2**:

### Pasang PM2
```cmd
npm install -g pm2
npm install -g pm2-windows-startup
pm2-startup install
```

### Buat file ecosystem PM2

Buat file `ecosystem.config.cjs` di folder project (`C:\lirik-cms`):

```javascript
module.exports = {
  apps: [
    {
      name: "lirik-api",
      cwd: "C:/lirik-cms",
      script: "artifacts/api-server/dist/index.mjs",
      interpreter: "node",
      env: {
        NODE_ENV: "production",
        PORT: "8080",
      },
    },
    {
      name: "lirik-web",
      cwd: "C:/lirik-cms",
      script: "node_modules/.bin/vite",
      args: "preview --config artifacts/lirik-cms/vite.config.ts --port 3000 --host 0.0.0.0",
      env: {
        PORT: "3000",
        BASE_PATH: "/",
        NODE_ENV: "production",
      },
    },
  ],
};
```

### Jalankan dengan PM2
```cmd
cd C:\lirik-cms
pm2 start ecosystem.config.cjs
pm2 save
```

Mulai sekarang aplikasi akan otomatis berjalan setiap kali Windows dinyalakan.

---

## Pembaruan Aplikasi

Jika ada update kode:

```cmd
cd C:\lirik-cms
git pull

pnpm install
pnpm --filter @workspace/db run push
pnpm --filter @workspace/api-server run build
pnpm --filter @workspace/lirik-cms run build

rem Kalau pakai PM2:
pm2 restart lirik-api lirik-web

rem Kalau manual (tutup jendela CMD lama, buka baru):
rem Jalankan ulang Jendela 1 dan Jendela 2 seperti Langkah 6
```

---

## Troubleshooting

### Tidak bisa connect ke database
- Pastikan service PostgreSQL berjalan: buka **Task Manager** → tab **Services** → cari `postgresql-x64-15`.
- Cek `DATABASE_URL` di file `.env` — pastikan username, password, dan nama database sudah benar.
- Coba koneksi manual: `"C:\Program Files\PostgreSQL\15\bin\psql.exe" -U lirik_user -d lirik_cms`

### Port 8080 atau 3000 sudah dipakai
- Ganti nilai `PORT_API` / `PORT_WEB` di `.env` dan sesuaikan juga di konfigurasi Apache Virtual Host.

### Apache XAMPP tidak bisa start (port 80 bentrok)
- Kemungkinan IIS atau aplikasi lain sudah memakai port 80. Ganti port Apache XAMPP ke 8081 di httpd.conf (`Listen 8081`), atau matikan IIS lewat `services.msc`.

### `pnpm install` gagal
- Pastikan koneksi internet aktif.
- Coba hapus folder `node_modules` dan file `pnpm-lock.yaml`, lalu jalankan ulang.

### Halaman admin kosong / tidak bisa login
- Pastikan kedua proses (API + Web) sudah berjalan.
- Buka DevTools browser (F12) → tab Console untuk melihat error.

---

## Ringkasan Port yang Digunakan

| Service | Port default | Keterangan |
|---|---|---|
| API Server | `8080` | Backend Express |
| Web Frontend | `3000` | Vite preview / dev server |
| Apache XAMPP | `80` | Reverse proxy (opsional) |
| PostgreSQL | `5432` | Database |
