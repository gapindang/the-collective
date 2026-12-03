# Setup project production

Target yang dipilih:

- Situs: https://the-collective-rose.vercel.app
- Vercel project: https://vercel.com/pindang-clouds-projects/the-collective
- Supabase project: https://supabase.com/dashboard/project/zmxpqdtzippbppxzvobq
- Supabase API: https://zmxpqdtzippbppxzvobq.supabase.co

## Status setup

- Deployment awal Vercel sudah ada dan halaman publik dapat dibuka melalui browser.
- Empat environment variable berikut sudah disimpan pada environment **Production** Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_DEMO_MODE=false`.
- Perubahan environment baru berlaku setelah deployment baru. Belum dilakukan redeploy dengan environment tersebut.
- `.env.local` sudah diisi URL project, publishable key yang dibaca dari dashboard, origin production, dan mode data asli. File ini diabaikan oleh Git.
- Migrasi `001_collective.sql` sudah diterapkan setelah persetujuan pengguna. Pemeriksaan SQL production menunjukkan 11 tabel publik dan 11 tabel dengan RLS aktif, 6 kategori, 1 site settings, 1 bucket private `project-media`, dan akses anon ke RPC simpan proyek diblokir.
- Site URL dan dua redirect URL production di bawah sudah disimpan di Supabase. Pendaftaran publik sudah dinonaktifkan.
- Email administrator pertama sudah diterima secara privat dan didaftarkan pada `team_invitations`; akun Auth dan undangan masih menunggu penyelesaian.
- Supabase meminta SMTP kustom untuk mengedit template email. Aplikasi disesuaikan untuk mendukung fragment undangan/recovery bawaan; perubahan callback ini perlu dideploy sebelum undangan dikirim.

## Urutan penyelesaian

1. Terapkan migrasi sekali setelah konfirmasi. Verifikasi sebelas tabel publik dengan RLS, enam kategori awal, satu record site settings, dan bucket private `project-media`.
2. Pada Supabase Authentication → URL Configuration, gunakan:

   ```text
   Site URL:
   https://the-collective-rose.vercel.app

   Redirect URLs:
   https://the-collective-rose.vercel.app/auth/confirm
   https://the-collective-rose.vercel.app/reset-password
   ```

3. Nonaktifkan pendaftaran publik. Siapkan template invitation/recovery sesuai `docs/SETUP.md` dan pengiriman email yang diperlukan.
4. Buat akun administrator melalui alur undangan setelah email penerima disepakati. Pengguna menetapkan password sendiri. Jangan memasukkan password atau service-role key ke source Git.
5. Sinkronkan perubahan lokal ke GitHub, termasuk perbaikan origin check dan penempatan loading boundaries. Repository saat ini masih memiliki perubahan yang belum di-commit.
6. Redeploy project Vercel setelah database dan Auth siap. Verifikasi `/`, `/projects`, `/team`, `/login`, proteksi dashboard, pemulihan password, upload, dan publish.

`SUPABASE_SERVICE_ROLE_KEY` belum dikonfigurasi. Nilai ini hanya untuk server dan dibutuhkan oleh fitur undangan dari dashboard aplikasi serta penghitung view. Fitur inti proyek memakai token anggota dan RLS.

Jalankan `npm.cmd run setup:check` untuk pemeriksaan read-only setelah koneksi API tersedia. Pada sesi penyiapan ini, jaringan terminal langsung diblokir (`EACCES`), sehingga akses dashboard dilakukan melalui browser.
