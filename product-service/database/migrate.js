const pool = require('../config/db');

async function hasColumn(columnName) {
    const [rows] = await pool.query(
        `SELECT COUNT(*) AS count
         FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = 'products'
           AND COLUMN_NAME = ?`,
        [columnName],
    );
    return Number(rows[0]?.count) > 0;
}

async function migrate() {
    if (!await hasColumn('category')) {
        await pool.query(
            "ALTER TABLE products ADD COLUMN category VARCHAR(100) NOT NULL DEFAULT 'Umum' AFTER stock",
        );
    }
    if (!await hasColumn('seller_id')) {
        await pool.query(
            'ALTER TABLE products ADD COLUMN seller_id VARCHAR(191) NULL AFTER category',
        );
    }
}

module.exports = migrate;
