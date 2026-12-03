const mysql = require("mysql2/promise");
require("dotenv").config();

let urlConfig = {};
const rawUrl =
    process.env.MYSQL_PUBLIC_URL ||
    process.env.MYSQL_URL ||
    process.env.DATABASE_URL;

if (rawUrl) {
    try {
        const parsed = new URL(rawUrl);
        urlConfig = {
            host: parsed.hostname,
            port: parsed.port ? Number(parsed.port) : 3306,
            user: decodeURIComponent(parsed.username),
            password: decodeURIComponent(parsed.password),
            database: parsed.pathname.replace(/^\//, "")
        };
    } catch {
        urlConfig = {};
    }
}

const host = process.env.DB_HOST || process.env.MYSQLHOST || urlConfig.host;
const user = process.env.DB_USER || process.env.MYSQLUSER || urlConfig.user;
const password =
    process.env.DB_PASSWORD ??
    process.env.MYSQLPASSWORD ??
    urlConfig.password;
const database =
    process.env.DB_NAME || process.env.MYSQLDATABASE || urlConfig.database;
const port = Number(
    process.env.DB_PORT || process.env.MYSQLPORT || urlConfig.port || 3306
);

const missingSettings = Object.entries({
    DB_HOST: host,
    DB_USER: user,
    DB_PASSWORD: password,
    DB_NAME: database
})
    .filter(([name, value]) =>
        name === "DB_PASSWORD"
            ? value === undefined || value === null
            : !value || !String(value).trim()
    )
    .map(([name]) => name);

if (missingSettings.length > 0) {
    throw new Error(
        `Faltan variables de conexión MySQL: ${missingSettings.join(", ")}`
    );
}

if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error("DB_PORT debe ser un puerto válido entre 1 y 65535");
}

const pool = mysql.createPool({
    host,
    user,
    password,
    database,
    port,
    waitForConnections: true,
    connectionLimit: 10
});

module.exports = pool;
