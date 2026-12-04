require('dotenv').config();
const mysql = require('mysql2/promise');
const productModel = require('../models/productModel');

function parseTargetConnection(uri) {
    const url = new URL(uri);
    if (!['mysql:', 'mysql2:'].includes(url.protocol)) {
        throw new Error('PRODUCT_CLOUD_DATABASE_URL harus menggunakan protokol mysql://');
    }

    return {
        host: url.hostname,
        port: Number(url.port || 3306),
        user: decodeURIComponent(url.username),
        password: decodeURIComponent(url.password),
        database: decodeURIComponent(url.pathname.replace(/^\/+/, '')),
        ssl: process.env.PRODUCT_CLOUD_DB_SSL === 'true'
            ? { rejectUnauthorized: process.env.PRODUCT_CLOUD_DB_SSL_REJECT_UNAUTHORIZED !== 'false' }
            : undefined,
    };
}

async function main() {
    if (!process.env.PRODUCT_CLOUD_DATABASE_URL) {
        throw new Error('PRODUCT_CLOUD_DATABASE_URL wajib diatur ke database MySQL online yang masih kosong.');
    }

    const target = await mysql.createConnection(parseTargetConnection(process.env.PRODUCT_CLOUD_DATABASE_URL));
    try {
        await target.query(`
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
            )
        `);

        const [[{ count }]] = await target.query('SELECT COUNT(*) AS count FROM products');
        if (Number(count) > 0) {
            throw new Error('Database online sudah berisi produk; migrasi dihentikan agar tidak menimpa data.');
        }

        const products = await productModel.getAllProducts();
        await target.beginTransaction();
        try {
            for (const product of products) {
                await target.execute(
                    `INSERT INTO products
                     (id, name, description, price, stock, image, category, seller_id, created_at, updated_at)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        product.id,
                        product.name,
                        product.description,
                        product.price,
                        product.stock,
                        product.image,
                        product.category || 'Umum',
                        product.seller_id,
                        product.created_at,
                        product.updated_at,
                    ],
                );
            }
            await target.commit();
        } catch (error) {
            await target.rollback();
            throw error;
        }

        console.log(`Migrasi berhasil: ${products.length} produk disalin ke database online.`);
    } finally {
        await target.end();
    }
}

main()
    .catch((error) => {
        console.error('Migrasi produk ke database online gagal:', error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await require('../config/db').end();
    });
