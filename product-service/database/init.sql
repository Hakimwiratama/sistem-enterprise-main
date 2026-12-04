CREATE TABLE IF NOT EXISTS products (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT NULL,
    price DECIMAL(12, 2) NOT NULL,
    stock INT UNSIGNED NOT NULL DEFAULT 0,
    image MEDIUMTEXT NOT NULL,
    category VARCHAR(100) NOT NULL DEFAULT 'Umum',
    seller_id VARCHAR(191) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE INDEX products_name_index ON products (name);

INSERT INTO products
    (id, name, description, price, stock, image, category, seller_id, created_at, updated_at)
VALUES
(1, 'Tas Laptop Kuliah', 'Tas laptop dengan kompartemen khusus untuk perlengkapan mahasiswa', 185000.00, 30, '/uploads/catalog-images/product-1.png', 'Tas', NULL, '2026-10-20 04:09:08', '2026-12-04 11:56:28'),
(2, 'Tas Laptop Kuliah Premium', 'Tas laptop tahan air dengan ruang tambahan untuk buku dan charger', 235000.00, 18, '/uploads/catalog-images/product-2.png', 'Umum', NULL, '2026-10-20 04:09:08', '2026-11-16 03:06:49'),
(3, 'ASUS Vivobook 14 X1404VA', 'ASUS Vivobook 14 X1404VA merupakan laptop modern yang dirancang untuk mendukung aktivitas belajar, bekerja, dan hiburan. Memiliki desain ringkas, performa andal, serta layar Full HD yang nyaman digunakan sehari-hari.', 7999000.00, 45, '/uploads/catalog-images/product-3.png', 'Laptop', NULL, '2026-10-29 07:21:25', '2026-12-04 11:59:11'),
(4, 'Mouse Wireless Ergonomis', 'Mouse nirkabel hemat daya yang nyaman untuk mengetik tugas dan skripsi', 125000.00, 25, '/uploads/catalog-images/product-4.png', 'Umum', NULL, '2026-10-29 07:23:36', '2026-11-16 03:06:49'),
(5, 'Powerbank 20000mAh Fast Charging', 'Pengisi daya portabel berkapasitas besar untuk cadangan baterai gadget di kampus', 299000.00, 10, '/uploads/catalog-images/product-5.png', 'Umum', NULL, '2026-10-29 07:23:49', '2026-11-16 03:06:49'),
(6, 'Laptop SlimBook 14', 'Laptop SlimBook 14 merupakan laptop dengan desain modern, tipis, dan ringan yang dirancang untuk menunjang kebutuhan belajar, bekerja, serta aktivitas sehari-hari. Dilengkapi layar 14 inci yang memberikan tampilan jernih dan nyaman digunakan. Memiliki performa responsif untuk menjalankan berbagai aplikasi, mengerjakan tugas, browsing, hingga multitasking ringan.', 5499000.00, 19, '/uploads/catalog-images/product-6.jpg', 'Laptop', '3', '2026-12-04 12:01:00', '2026-12-04 12:01:00'),
(7, 'DELL ALIENWARE PRO WIRELESS GAMING KEYBOARD PROFESSIONAL - Hitam', 'DELL Alienware Pro Wireless Gaming Keyboard Professional merupakan keyboard gaming premium dengan desain elegan berwarna hitam yang dirancang untuk memberikan pengalaman mengetik dan bermain game yang nyaman serta responsif. Dilengkapi teknologi konektivitas wireless untuk penggunaan yang lebih fleksibel tanpa kabel yang mengganggu. Memiliki desain profesional, konstruksi berkualitas, dan fitur yang mendukung kebutuhan gamer maupun pengguna komputer sehari-hari.', 3499000.00, 13, '/uploads/catalog-images/product-7.jpg', 'Aksesoris Komputer → Keyboard Gaming', '3', '2026-12-04 12:02:18', '2026-12-04 12:02:18'),
(9, 'REDRAGON M908 Wired Gaming Mouse Max 12400 DPI Precision 12 MMO Programmable Side Buttons', 'REDRAGON M908 Wired Gaming Mouse merupakan mouse gaming berkualitas tinggi yang dirancang untuk memberikan kontrol presisi dan kenyamanan maksimal saat bermain game. Dilengkapi sensor dengan sensitivitas hingga 12.400 DPI yang memungkinkan pengguna mengatur kecepatan pergerakan kursor sesuai kebutuhan. Memiliki 12 tombol programmable di bagian samping yang memudahkan pengguna menjalankan berbagai perintah, terutama untuk game MMO. Desain ergonomis membuat mouse nyaman digunakan untuk bermain game dalam waktu lama.', 450000.00, 38, '/uploads/catalog-images/product-9.jpg', 'Aksesoris Komputer → Mouse Gaming', '3', '2026-12-04 12:05:15', '2026-12-04 12:05:15'),
(10, 'MAX PRO Headset Bluetooth Wireless 5.3 Stereo Sound Foldable HiRes Audio Headphone Ringan Nyaman', 'MAX PRO Headset Bluetooth Wireless 5.3 merupakan headphone nirkabel dengan desain modern dan praktis yang memberikan pengalaman mendengarkan musik lebih nyaman. Dilengkapi teknologi Bluetooth 5.3 untuk koneksi yang stabil, kualitas suara stereo Hi-Res Audio, serta desain foldable (dapat dilipat) sehingga mudah dibawa dan disimpan. Memiliki desain ringan dan nyaman digunakan untuk mendengarkan musik, menonton film, bermain game, maupun melakukan aktivitas sehari-hari.', 299000.00, 50, '/uploads/catalog-images/product-10.jpg', 'Headset Bluetooth / Headphone Wireless', '3', '2026-12-04 12:07:27', '2026-12-04 12:07:27'),
(11, 'SSD Laptop Portable SSD External SSD Eksternal 2TB SSD Eksternal dengan Kapasitas 4TB USB 3.1 C Terbuat dari Aluminium Alloy', 'Portable External SSD merupakan perangkat penyimpanan eksternal berkecepatan tinggi yang dirancang untuk menyimpan dan memindahkan berbagai jenis file dengan mudah. Memiliki pilihan kapasitas penyimpanan hingga 2TB dan 4TB sehingga cocok untuk menyimpan dokumen, foto, video, aplikasi, maupun file berukuran besar. Dilengkapi koneksi USB 3.1 Type-C untuk mendukung transfer data serta material Aluminium Alloy yang memberikan desain kokoh, elegan, dan praktis dibawa ke mana saja. Cocok digunakan untuk laptop maupun perangkat yang mendukung koneksi USB Type-C.', 2000000.00, 37, '/uploads/catalog-images/product-11.jpg', 'SSD Eksternal (Portable SSD)', '3', '2026-12-04 12:10:40', '2026-12-04 12:10:40');
