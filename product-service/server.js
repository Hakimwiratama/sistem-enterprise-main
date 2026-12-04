const app = require('./apps');
require('dotenv').config();
const migrate = require('./database/migrate');

const PORT = process.env.PORT || 3000;

migrate()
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