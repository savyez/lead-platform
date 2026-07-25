import pg from 'pg';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
    path: path.join(__dirname, '.env'),
});

export const db = new pg.Pool({
    host: String(process.env.DB_HOST),
    port: parseInt(process.env.DB_PORT),
    user: String(process.env.DB_USER),
    password: String(process.env.DB_PASSWORD),
    database: String(process.env.DB_NAME),
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

export async function getDb() {
    const client = await db.connect();
    return client;
}

export async function query(sql, params = []) {
    const client = await getDb();
    try {   
        const result = await client.query(sql, params);
        return result.rows;
    } finally {
        client.release();
    }
}

export async function execute(sql, params = []) {
    const client = await getDb();
    try {
        const result = await client.query(sql, params);
        return result.rows;
    } finally {
        client.release();
    }
}

export async function closeDb(client) {
    client.release();
}

export async function createUser(name, email, password) {
    const hashedPassword = await bcrypt.hash(password, parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10));
    const sql = 'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, role, created_at';
    const result = await query(sql, [name, email, hashedPassword]);
    return result[0];
}

export async function findUserByEmail(email) {
    const sql = 'SELECT * FROM users WHERE LOWER(email) = LOWER($1)';
    const result = await query(sql, [email]);
    return result[0] || null;
}

export async function findUserById(id) {
    const sql = 'SELECT id, name, email, role, created_at FROM users WHERE id = $1';
    const result = await query(sql, [id]);
    return result[0] || null;
}