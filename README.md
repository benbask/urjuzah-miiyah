# Al-Urjuzah al-Mi'iyyah

Situs statis untuk membaca **Al-Urjuzah al-Mi'iyyah**, syair 100 bait karya Ibn Abi al-'Izz al-Hanafi tentang perjalanan hidup Nabi Muhammad ﷺ.

## Fitur

- 100 bait bernomor, lengkap dengan teks Arab dan terjemahan Indonesia.
- Pembuka (bait 0) berisi basmalah, judul kitab, dan nama penulis, termasuk audio pembukanya.
- Setiap kata Arab dapat diketuk untuk melihat arti, transliterasi, dan konteks baitnya.
- Pencarian berdasarkan nomor bait, teks Arab, terjemahan, atau arti kata.
- Tiga pilihan qari dengan pemutar audio yang menyorot kata yang sedang dibacakan; waktu tiap kata dihitung ulang dari bobot mora dan jeda audio agar lebih pas dengan teks.
- Saat audio berjalan, arti kata muncul sebagai label kecil melayang di atas kata yang sedang disorot.
- Tema gelap/terang, pengatur ukuran teks, dan tata letak responsif untuk ponsel.

## Sumber

Teks, terjemahan, dan rekaman audio bersumber dari [quran.manamart.id](https://quran.manamart.id/poems). Terjemahan oleh Abu Asma Andre. Situs ini disusun ulang sebagai halaman statis untuk membaca bait per bait.

## Struktur

```
index.html          Halaman utama
styles.css          Gaya, tema, dan tata letak responsif
app.js              Rendering bait, popup kata, pencarian, dan pemutar audio
data/poem-data.js   Data 100 bait + pembuka (teks, terjemahan, waktu audio, arti kata)
audio/              Tiga berkas rekaman MP3
assets/             Font Amiri Quran dan Noto Naskh (WOFF2)
```

Tanpa proses build: cukup buka `index.html` melalui server statis apa pun.
