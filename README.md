# ZOOM RENTAL PLATFORM

Platform penyewaan layanan Zoom Meeting secara online — full-stack, multi-user, siap dikembangkan menjadi sistem bisnis komersial.

## Ringkasan

Aplikasi web full-stack (Next.js 14 App Router + Prisma + SQLite) dengan tiga peran pengguna (**Konsumen**, **Operator**, **Superadmin**), satu akun Zoom utama yang dikelola terpusat, sistem pemesanan bertahap dengan perhitungan harga di backend, pencegahan double booking dengan jeda antarmeeting, verifikasi pembayaran manual, manajemen Zoom Meeting (manual atau otomatis via Zoom API), layanan virtual background, notifikasi in-app, invoice siap cetak PDF, laporan + ekspor Excel/CSV, audit log, backup database, serta dukungan **PWA** (dapat dipasang di Android/iOS dari browser, tanpa APK).

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| Frontend | Next.js 14 (App Router), React 18, Tailwind CSS 3, Recharts |
| Backend | Next.js Route Handlers (REST API), Node.js |
| Database | SQLite via Prisma ORM (siap dipindah ke PostgreSQL dengan mengganti `provider` di `prisma/schema.prisma`) |
| Autentikasi | JWT (jose) di cookie httpOnly + bcryptjs, RBAC 3 peran |
| PWA | `manifest.webmanifest`, Service Worker (`public/sw.js`), ikon lengkap |

## Menjalankan

```bash
npm install
npx prisma db push        # buat/diperbarui skema database
node prisma/seed.js       # data awal (paket, rekening, aturan, akun demo)
npm run dev               # http://localhost:3000
```

Akun demo:

| Peran | Email | Password |
| --- | --- | --- |
| Superadmin | admin@zoomrental.id | Admin123! |
| Operator | operator@zoomrental.id / operator2@zoomrental.id | Operator123! |
| Konsumen | konsumen@zoomrental.id | Konsumen123! |

## Struktur

```
src/
├── lib/            # db, auth (JWT/bcrypt/RBAC/rate-limit), pricing & booking engine,
│                   # settings, notify (notifikasi/reminder/activity log), zoom (API integrasi), constants
├── components/     # ui.js (Toast/Modal/Badge/...), client.js (Shell dashboard, API helper, PWA),
│                   # CalendarView, DetailBooking, OperatorBookingDetail, PageShell
└── app/
    ├── page.js + paket/cara-pemesanan/faq/kontak/tentang/syarat-ketentuan/kebijakan-privasi  (publik)
    ├── login, daftar, lupa-password, reset-password
    ├── invoice/[number]      # invoice terproteksi, siap print/save PDF
    ├── app/        # dashboard konsumen (wizard 6 tahap, pesanan, pembayaran, kalender, zoom, VB, dll)
    ├── operator/   # dashboard operator (verifikasi, kalender, meeting, tugas, VB, konsumen, riwayat)
    ├── admin/      # dashboard superadmin (statistik+grafik, pengguna, paket, harga, booking,
    │               # kalender, akun zoom, pembayaran, rekening, laporan, pengaturan, hak akses, log, backup)
    └── api/        # auth, packages, addons, availability, bookings (+preview/meeting), payments,
                    # invoices, virtual-backgrounds, notifications, upload, users, operators, tasks,
                    # public/settings, admin/* (stats, users, settings, bank-accounts, coupons,
                    # availability, maintenance, zoom-account, reports, refunds, activity-logs, backup)
```

## Alur Operasional

1. Konsumen registrasi → login.
2. Wizard pemesanan 6 tahap: paket → informasi acara (kalender slot real-time) → layanan tambahan → info tambahan → ringkasan harga (dihitung **backend**, snapshot disimpan) → pembayaran.
3. Pesanan dibuat → nomor booking/invoice otomatis → jadwal **reservasi sementara** (batas dapat diatur; lewat batas → status EXPIRED, slot dilepas).
4. Konsumen unggah bukti transfer → operator **verifikasi pembayaran**.
5. Operator **menyetujui/menolak** pesanan (pengecekan ulang bentrok sebelum approve), menugaskan operator.
6. Operator menyiapkan Zoom Meeting (manual, atau otomatis **Zoom Server-to-Server OAuth** bila credentials diisi; fallback otomatis ke manual).
7. Konsumen menerima Meeting ID/Passcode/Join URL + notifikasi; reminder otomatis H-1.
8. Operator menjalankan meeting (mulai/selesai), tugas tercatat, kinerja operator terupdate.
9. Superadmin memantau statistik/grafik, mengatur harga (pesanan lama tetap snapshot), rekening, kupon, pengguna, dan mengunduh laporan/backup.

## Keamanan

- Password bcrypt (10 rounds), JWT httpOnly cookie, rate limiting login/registrasi.
- RBAC ketat di setiap endpoint (`authed(role)`), konsumen hanya melihat data miliknya.
- Validasi & perhitungan harga **hanya di backend** (frontend tidak dipercaya).
- Pencegahan double booking via transaksi Prisma + cek bentrok termasuk jeda antarmeeting, ulang saat approve.
- Upload dibatasi tipe (PNG/JPG/WEBP/PDF) + magic bytes + maks 5 MB, nama file di-random.
- Secret Zoom API tidak pernah dikembalikan penuh; Host Key/password akun utama tidak pernah ditampilkan ke konsumen.
- Audit log (`activity_logs`) untuk seluruh aksi penting; backup JSON seluruh tabel (tanpa hash password).

## Pengujian

```bash
node scripts/e2e-test.js   # 60 pengujian end-to-end API (alur lengkap + keamanan + anti-bentrok)
```

## Deploy via GitHub

### 1. Unggah kode ke repositori GitHub

```bash
# di dalam folder proyek
git init
git add .
git commit -m "Zoom Rental Platform v1.0"
git branch -M main
git remote add origin https://github.com/USERNAME/zoom-rental-platform.git
git push -u origin main
```

> `.gitignore` sudah mengecualikan `node_modules`, `.next`, `.env`, dan file database — repo akan tetap bersih.

### 2. Instalasi di server (semua opsi hosting)

```bash
git clone https://github.com/USERNAME/zoom-rental-platform.git
cd zoom-rental-platform
cp .env.example .env
# edit .env → isi JWT_SECRET baru (wajib!) dan DATABASE_URL
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"  # generator secret
npm install
npx prisma db push        # membuat struktur database
node prisma/seed.js       # paket, rekening, aturan jadwal, akun demo
npm run build
npm start                 # berjalan di port 3000
```

### Opsi A — VPS (Ubuntu + Node 18/20) — *paling mudah, cocok untuk SQLite*

```bash
# jalankan permanen dengan PM2
npm install -g pm2
pm2 start npm --name zoom-rental -- start
pm2 save && pm2 startup
```

Lalu pasang Nginx sebagai reverse proxy + HTTPS (Certbot):

```nginx
server {
  server_name domainanda.com;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

```bash
sudo certbot --nginx -d domainanda.com   # HTTPS otomatis
```

### Opsi B — Railway / Render (deploy langsung dari GitHub)

- **Build Command:** `npm install && npx prisma db push && npm run build`
- **Start Command:** `npm start`
- **Environment:** `DATABASE_URL`, `JWT_SECRET`
- Catatan: filesystem container bisa ter-reset saat redeploy — pasang *persistent volume* untuk file SQLite, atau pindah ke PostgreSQL (lihat bagian *Konfigurasi lanjutan*).

### Opsi C — Vercel

Filesystem Vercel bersifat *read-only* (serverless), sehingga SQLite **tidak didukung untuk produksi**. Dua langkah:

1. Pindahkan database ke PostgreSQL (Neon/Supabase free tier): ubah `provider = "postgresql"` di `prisma/schema.prisma`, set `DATABASE_URL` dari provider tersebut, jalankan `npx prisma db push` + seed secara lokal atau lewat job sekali jalan.
2. Push repo ke GitHub → *Import Project* di Vercel → isi `DATABASE_URL` & `JWT_SECRET` pada *Environment Variables* → Deploy.

### Checklist sebelum go-live

- [ ] Ganti `JWT_SECRET` dengan nilai acak baru.
- [ ] Ganti atau hapus akun demo (admin/operator/konsumen) dari menu **Hak Akses**.
- [ ] Ganti password semua akun & aktifkan HTTPS (cookie login dikirim hanya lewat HTTPS).
- [ ] Atur nomor rekening & instruksi pembayaran di menu **Rekening**.
- [ ] Rutin mengunduh **Backup** dari dashboard admin (JSON seluruh tabel) atau salin file `dev.db`.
- [ ] Isi kredensial Zoom API di menu **Akun Zoom** bila ingin pembuatan meeting otomatis.

## Konfigurasi lanjutan

- **Zoom API**: isi Account ID / Client ID / Client Secret di `/admin/zoom` → status integrasi berubah "Terhubung", operator dapat mencentang "Buat otomatis via Zoom API" saat menyiapkan meeting.
- **Payment gateway (QRIS/VA/E-wallet)**: arsitektur webhook disiapkan — tambahkan endpoint webhook dengan verifikasi tanda tangan + idempotency, dan metode pembayaran pada pesanan sudah memisahkan `method: QRIS/GATEWAY`.
- **WhatsApp/Email gateway**: template pesan dapat diatur di `/admin/pengaturan`; integrasi provider tinggal disambungkan pada `src/lib/notify.js`.
- **Pindah ke PostgreSQL**: ubah `provider = "postgresql"` pada `prisma/schema.prisma`, sesuaikan `DATABASE_URL`, jalankan `prisma db push`.
