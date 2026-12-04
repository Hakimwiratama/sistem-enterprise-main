require('dotenv').config();
const fs = require('node:fs/promises');
const path = require('node:path');
const productModel = require('../models/productModel');
const { r2Enabled, storeImage } = require('../services/productImageStorage');

const uploadDirectory = process.env.PRODUCT_UPLOAD_DIR || path.join(__dirname, '..', 'uploads');
const publicBaseUrl = (process.env.R2_PUBLIC_BASE_URL || '').replace(/\/+$/, '');

function detectImageType(buffer) {
    if (
        buffer.length >= 8 &&
        buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    ) return { contentType: 'image/png', extension: 'png' };
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return { contentType: 'image/jpeg', extension: 'jpg' };
    }
    if (
        buffer.length >= 12 &&
        buffer.toString('ascii', 0, 4) === 'RIFF' &&
        buffer.toString('ascii', 8, 12) === 'WEBP'
    ) return { contentType: 'image/webp', extension: 'webp' };
    return null;
}

async function readLegacyImage(image) {
    if (image.startsWith('/uploads/')) {
        const filename = path.basename(image);
        if (filename !== image.slice('/uploads/'.length)) {
            throw new Error(`Path foto tidak valid: ${image}`);
        }
        return fs.readFile(path.join(uploadDirectory, filename));
    }

    const encoded = image.replace(/^data:image\/(?:png|jpeg|webp);base64,/i, '');
    return Buffer.from(encoded, 'base64');
}

async function main() {
    if (!r2Enabled) {
        throw new Error('Konfigurasi Cloudflare R2 wajib tersedia untuk migrasi foto.');
    }

    const products = await productModel.getAllProducts();
    let migrated = 0;
    let skipped = 0;

    for (const product of products) {
        if (typeof product.image !== 'string' || !product.image) {
            throw new Error(`Produk ${product.id} tidak memiliki foto yang valid.`);
        }
        if (
            product.image.startsWith(`${publicBaseUrl}/`) ||
            /^https?:\/\//i.test(product.image)
        ) {
            skipped += 1;
            continue;
        }

        const buffer = await readLegacyImage(product.image);
        const detected = detectImageType(buffer);
        if (!detected) {
            throw new Error(`Format foto produk ${product.id} tidak didukung; tidak ada perubahan database untuk produk ini.`);
        }

        const remoteImage = await storeImage(buffer, detected);
        await productModel.updateProductImage(product.id, remoteImage);
        migrated += 1;
        console.log(`Migrasi foto produk ${product.id} selesai.`);
    }

    console.log(`Selesai. Foto dimigrasikan: ${migrated}; sudah online/dilewati: ${skipped}.`);
}

main()
    .catch((error) => {
        console.error('Migrasi foto ke Cloudflare R2 gagal:', error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await require('../config/db').end();
    });
