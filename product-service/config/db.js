const mysql = require('mysql2/promise');
require('dotenv').config();

const ssl = process.env.DB_SSL === 'true'
    ? { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false' }
    : undefined;
const connection = process.env.DATABASE_URL || process.env.MYSQL_URL;
const connectionOptions = connection
    ? (() => {
        const url = new URL(connection);
        if (!['mysql:', 'mysql2:'].includes(url.protocol)) {
            throw new Error('DATABASE_URL harus menggunakan protokol mysql://');
        }
        return {
            host: url.hostname,
            port: Number(url.port || 3306),
            user: decodeURIComponent(url.username),
            password: decodeURIComponent(url.password),
            database: decodeURIComponent(url.pathname.replace(/^\/+/, '')),
            ssl,
        };
    })()
    : {
        host: process.env.MYSQLHOST || process.env.DB_HOST || 'localhost',
        port: Number(process.env.MYSQLPORT || process.env.DB_PORT || 3306),
        user: process.env.MYSQLUSER || process.env.DB_USER || 'root',
        password: process.env.MYSQLPASSWORD || process.env.DB_PASSWORD || '',
        database: process.env.MYSQLDATABASE || process.env.DB_NAME || 'productdb',
        ssl,
    };

const pool = mysql.createPool({
    ...connectionOptions,
    waitForConnections: true,
    connectionLimit: 10,
});

module.exports = pool;