const app = require('./apps');
require('dotenv').config();
const migrate = require('./database/migrate');
const fs = require('node:fs/promises');
const { constants } = require('node:fs');
const path = require('node:path');

const PORT = process.env.PORT || 3000;
const uploadDirectory = process.env.PRODUCT_UPLOAD_DIR || path.join(__dirname, 'uploads');
const catalogImagesDirectory = path.join(__dirname, 'database', 'catalog-images');

async function seedCatalogImages() {
    const files = await fs.readdir(catalogImagesDirectory);
    const destination = path.join(uploadDirectory, 'catalog-images');
    await fs.mkdir(destination, { recursive: true });

    for (const file of files) {
        if (!/^product-\d+\.(?:jpg|png|webp)$/.test(file)) continue;
        try {
            await fs.copyFile(
                path.join(catalogImagesDirectory, file),
                path.join(destination, file),
                constants.COPYFILE_EXCL,
            );
        } catch (error) {
            if (error.code !== 'EEXIST') throw error;
        }
    }
}

Promise.all([migrate(), seedCatalogImages()])
    .then(() => {
        app.listen(PORT, () => {
            console.log('Product Service siap:');
            console.log(`  API products: http://localhost:${PORT}/products`);
            console.log(`  OpenAPI untuk Insomnia: http://localhost:${PORT}/openapi.json`);
            console.log(`  Health check: http://localhost:${PORT}/health`);
        });
    })
    .catch((error) => {
        console.error('Migrasi database Product Service gagal:', error);
        process.exit(1);
    });