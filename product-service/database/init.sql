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

INSERT INTO products (name, description, price, stock, image, category) VALUES
('Laptop SlimBook 14', 'Laptop ringan untuk kerja, kuliah, dan produktivitas harian.', 7800000.00, 12, '/uploads/laptop.jpg', 'Laptop'),
('DELL ALIENWARE PRO WIRELESS GAMING KEYBOARD PROFESSIONAL - Hitam', 'Keyboard gaming nirkabel professional dengan hot-swappable switches dan pencahayaan RGB.', 5200000.00, 25, '/uploads/alienware-keyboard.jpg', 'Aksesoris'),
('REDRAGON M908 Wired Gaming Mouse Max 12400 DPI Precision 12 MMO Programmable Side Buttons', 'Mouse gaming kabel presisi tinggi dengan hingga 12400 DPI dan 12 tombol samping programmable.', 366800.00, 30, '/uploads/redragon-m908.webp', 'Aksesoris'),
('MAX PRO Headset Bluetooth Wireless 5.3 Stereo Sound Foldable HiRes Audio Headphone Ringan Nyaman', 'Headset Bluetooth 5.3 dengan suara stereo jernih, desain lipat, dan bantalan yang ringan serta nyaman.', 118000.00, 18, '/uploads/max-pro-headset.jpg', 'Audio'),
('SSD Laptop Portable SSD External SSD Eksternal 2TB SSD Eksternal dengan Kapasitas 4TB USB 3.1 C Terbuat dari Aluminium Alloy', 'SSD eksternal berkecepatan tinggi dengan konektor USB 3.1 Type-C dan bodi aluminium alloy yang ringkas serta awet.', 180000.00, 20, '/uploads/portable-external-ssd.png', 'Storage'),
('Ugreen USB Hub Type C 6 in 1 USB 3.0 HDMI 4K 60Hz SD TF Card RJ45 Lan', 'Hub USB Type-C 6 in 1 dengan USB 3.0, HDMI 4K 60Hz, slot SD/TF, dan port RJ45 LAN.', 359000.00, 16, '/uploads/ugreen-usb-hub.png', 'Aksesoris');