# Simulasi Tata Surya Mini Berbasis WebGL 2

## Deskripsi Proyek

Proyek ini merupakan pengembangan visualisasi tata surya mini berbasis WebGL 2 yang dibuat untuk memenuhi tugas mata kuliah Grafika Komputer.

Repository ini berisi implementasi visualisasi tata surya, demonstrasi penggunaan framebuffer untuk menghasilkan tampilan pengamatan teleskop, serta aset gambar planet dan objek astronomi.

## Teknologi yang Digunakan

- HTML5
- CSS3
- JavaScript
- WebGL 2
- GLSL ES 3.00
- Canvas 2D

## Struktur Repository

```text
Grafika-komputer-03/
├── grafika/
│   ├── assets/
│   ├── dokumentasi/
│   │   ├── 01-screenshot-utama.png
│   │   ├── 02-screenshot-kedua.png
│   │   ├── 03-screenshot-ketiga.png
│   │   └── 04-screenshot-keempat.png
│   ├── framebuffer.js
│   ├── index.html
│   └── style.css
├── tata-surya-mini/
│   ├── assets/
│   ├── index.html
│   └── README.md
└── README.md
```

## Implementasi Grafika Komputer

Repository ini memuat beberapa bagian implementasi:

- S1: Vertex shader dan fragment shader menggunakan GLSL ES 3.00.
- S2: Perhitungan matriks transformasi, kamera perspektif, dan depth testing.
- S3: Penyediaan aset tekstur gambar untuk objek astronomi.
- S4: Penggunaan framebuffer untuk proses render-to-texture dan visualisasi teleskop.
- S5: Implementasi interaksi melalui keyboard dan mouse.

## Menjalankan Program

Program demonstrasi framebuffer dapat dijalankan melalui server lokal.

1. Buka folder repository menggunakan Visual Studio Code.
2. Buka file `grafika/index.html`.
3. Jalankan menggunakan ekstensi Live Server.
4. Program akan terbuka melalui browser.

## Dokumentasi

Screenshot hasil visualisasi tersedia di folder `grafika/dokumentasi/`.

## Pengembangan

Proyek ini dikembangkan secara berkelompok sebagai bagian dari tugas mata kuliah Grafika Komputer.