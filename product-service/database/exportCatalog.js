const fs = require('node:fs/promises');
const path = require('node:path');

const apiUrl = (process.env.PRODUCT_API_URL || 'http://localhost:8080').replace(/\/+$/, '');
const imagesDirectory = path.join(__dirname, 'catalog-images');
const catalogPath = path.join(__dirname, 'catalog.json');
const initSqlPath = path.join(__dirname, 'init.sql');

function detectImageExtension(buffer) {
    if (
        buffer.length >= 8 &&
        buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    ) return 'png';
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return 'jpg';
    }
    if (
        buffer.length >= 12 &&
        buffer.toString('ascii', 0, 4) === 'RIFF' &&
        buffer.toString('ascii', 8, 12) === 'WEBP'
    ) return 'webp';
    throw new Error('Foto bukan file JPG, PNG, atau WEBP yang valid.');
}

async function getImageBuffer(image) {
    if (typeof image !== 'string' || !image.trim()) {
        throw new Error('Produk tidak memiliki foto.');
    }

    if (image.startsWith('/uploads/')) {
        const response = await fetch(new URL(image, `${apiUrl}/`));
        if (!response.ok) {
            throw new Error(`Foto ${image} gagal diunduh (HTTP ${response.status}).`);
        }
        return Buffer.from(await response.arrayBuffer());
    }

    const dataUri = /^data:image\/(?:png|jpeg|webp);base64,(.+)$/i.exec(image);
    if (dataUri) return Buffer.from(dataUri[1], 'base64');
    if (/^https?:\/\//i.test(image)) {
        const response = await fetch(image);
        if (!response.ok) {
            throw new Error(`Foto ${image} gagal diunduh (HTTP ${response.status}).`);
        }
        return Buffer.from(await response.arrayBuffer());
    }

    return Buffer.from(image, 'base64');
}

function sqlString(value) {
    if (value === null || value === undefined) return 'NULL';
    return `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
}

function sqlTimestamp(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) throw new Error(`Waktu produk tidak valid: ${value}`);
    return sqlString(date.toISOString().slice(0, 19).replace('T', ' '));
}

function createInitSql(products) {
    const rows = products.map((product) => {
        const id = Number(product.id);
        const price = Number(product.price);
        const stock = Number(product.stock);
        if (!Number.isInteger(id) || id < 1 || !Number.isFinite(price) || !Number.isInteger(stock)) {
            throw new Error(`Data produk ${product.id} tidak valid.`);
        }

        return `(${id}, ${sqlString(product.name)}, ${sqlString(product.description)}, ${price.toFixed(2)}, ${stock}, ${sqlString(product.image)}, ${sqlString(product.category || 'Umum')}, ${sqlString(product.seller_id)}, ${sqlTimestamp(product.created_at)}, ${sqlTimestamp(product.updated_at)})`;
    });

    return `CREATE TABLE IF NOT EXISTS products (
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
${rows.join(',\n')};
`;
}

async function main() {
    const response = await fetch(`${apiUrl}/products`);
    if (!response.ok) throw new Error(`Gagal membaca katalog (HTTP ${response.status}).`);
    const payload = await response.json();
    if (!Array.isArray(payload.data)) throw new Error('Respons katalog tidak berisi daftar produk.');

    await fs.mkdir(imagesDirectory, { recursive: true });
    const products = [];
    for (const product of payload.data) {
        const id = Number(product.id);
        if (!Number.isInteger(id) || id < 1) throw new Error('ID produk tidak valid.');
        const buffer = await getImageBuffer(product.image);
        const extension = detectImageExtension(buffer);
        const fileName = `product-${id}.${extension}`;
        await fs.writeFile(path.join(imagesDirectory, fileName), buffer);
        products.push({
            id,
            name: product.name,
            description: product.description ?? null,
            price: String(product.price),
            stock: Number(product.stock),
            image: `/uploads/catalog-images/${fileName}`,
            category: product.category || 'Umum',
            seller_id: product.seller_id ?? null,
            created_at: product.created_at,
            updated_at: product.updated_at,
        });
    }

    products.sort((first, second) => first.id - second.id);
    await fs.writeFile(catalogPath, `${JSON.stringify(products, null, 2)}\n`);
    await fs.writeFile(initSqlPath, createInitSql(products));
    console.log(`Ekspor selesai: ${products.length} produk dan foto tersimpan di product-service/database.`);
}

main().catch((error) => {
    console.error('Ekspor katalog gagal:', error.message);
    process.exitCode = 1;
});
