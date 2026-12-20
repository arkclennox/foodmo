# Content API di VPS

Menjalankan app Next.js lengkap (admin dan API) di VPS supaya agent bisa menambah atau mengedit listing dan artikel lewat `/api/external/*`. Situs publik foodmo.id tetap statis.

## Setup (sekali)

```bash
# di VPS (Node.js 20+, RAM ≥ 2 GB)
git clone https://github.com/arkclennox/foodmo.git && cd foodmo
# dari komputer owner:
#   scp .env.local user@vps:~/foodmo/.env.local
bash deploy/vps/setup.sh
pm2 startup   # ikuti perintah yang dicetak, supaya hidup lagi setelah reboot
```

Untuk update kode: `git pull` lalu jalankan `bash deploy/vps/setup.sh` lagi.

## Membuat API key untuk agent

Server hanya mendengarkan di `127.0.0.1:3000`, jadi admin dibuka lewat SSH tunnel:

```bash
ssh -L 3000:127.0.0.1:3000 user@vps
```

Buka http://localhost:3000/admin → **API Keys** → buat key dengan izin secukupnya (`listings:create`, `listings:update`, `articles:create`, `articles:update`). Simpan di environment agent:

```bash
FOODMO_API_URL=http://127.0.0.1:3000
FOODMO_API_KEY=dk_...
```

Berikan [agent-guide.md](../../agent-guide.md) ke agent sebagai referensi API.

## Menerbitkan ke foodmo.id

Perubahan langsung masuk ke database, tetapi situs statis baru ter-update setelah `npm run deploy:static` dijalankan (di komputer owner, atau di VPS dengan `CLOUDFLARE_API_TOKEN` dan `CLOUDFLARE_ACCOUNT_ID`).

## Keamanan

- Jangan buka port 3000 ke internet (`ufw deny 3000` kalau perlu).
- `.env.local` berisi kredensial production: `chmod 600`, jangan di-commit, dan jangan diberikan ke agent.
- Rate limit 60 request/menit per key. Kalau agent bermasalah, cabut key-nya di admin.
