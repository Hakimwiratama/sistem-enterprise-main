const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { DeleteObjectCommand, PutObjectCommand, S3Client } = require('@aws-sdk/client-s3');

const uploadDirectory = process.env.PRODUCT_UPLOAD_DIR || path.join(__dirname, '..', 'uploads');
const r2Settings = {
    accountId: process.env.R2_ACCOUNT_ID,
    bucket: process.env.R2_BUCKET,
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    publicBaseUrl: process.env.R2_PUBLIC_BASE_URL,
};
const configuredR2Values = Object.values(r2Settings).filter(Boolean).length;
const r2Enabled = configuredR2Values > 0;

if (r2Enabled && configuredR2Values !== Object.keys(r2Settings).length) {
    throw new Error('R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, dan R2_PUBLIC_BASE_URL wajib dikonfigurasi bersama.');
}

const publicBaseUrl = r2Enabled
    ? new URL(r2Settings.publicBaseUrl)
    : null;

if (publicBaseUrl && publicBaseUrl.protocol !== 'https:') {
    throw new Error('R2_PUBLIC_BASE_URL harus menggunakan HTTPS.');
}

const s3 = r2Enabled
    ? new S3Client({
        region: 'auto',
        endpoint: `https://${r2Settings.accountId}.r2.cloudflarestorage.com`,
        forcePathStyle: true,
        credentials: {
            accessKeyId: r2Settings.accessKeyId,
            secretAccessKey: r2Settings.secretAccessKey,
        },
    })
    : null;

function objectKey(extension) {
    return `products/${crypto.randomUUID()}.${extension}`;
}

async function storeImage(buffer, { extension, contentType }) {
    const key = objectKey(extension);

    if (r2Enabled) {
        await s3.send(new PutObjectCommand({
            Bucket: r2Settings.bucket,
            Key: key,
            Body: buffer,
            ContentType: contentType,
            CacheControl: 'public, max-age=31536000, immutable',
        }));
        return `${publicBaseUrl.toString().replace(/\/+$/, '')}/${key}`;
    }

    await fs.mkdir(uploadDirectory, { recursive: true });
    await fs.writeFile(path.join(uploadDirectory, path.basename(key)), buffer, { flag: 'wx' });
    return `/uploads/${path.basename(key)}`;
}

async function removeImage(image) {
    if (typeof image !== 'string') return;

    if (r2Enabled) {
        let imageUrl;
        try {
            imageUrl = new URL(image);
        } catch {
            imageUrl = null;
        }
        const basePath = publicBaseUrl.pathname.replace(/\/+$/, '');
        if (
            imageUrl &&
            imageUrl.origin === publicBaseUrl.origin &&
            imageUrl.pathname.startsWith(`${basePath}/products/`)
        ) {
            const key = decodeURIComponent(imageUrl.pathname.slice(basePath.length + 1));
            await s3.send(new DeleteObjectCommand({ Bucket: r2Settings.bucket, Key: key }));
            return;
        }
    }

    const match = /^\/uploads\/([a-f0-9-]+)\.(png|jpg|webp)$/.exec(image);
    if (!match) return;
    await fs.unlink(path.join(uploadDirectory, path.basename(image))).catch((error) => {
        if (error.code !== 'ENOENT') throw error;
    });
}

module.exports = { removeImage, r2Enabled, storeImage };
