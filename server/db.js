import pg from 'pg';
import bcrypt from 'bcrypt';

export const db = new pg.Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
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
    const hashedPassword = await bcrypt.hash(password, 10);
    const sql = 'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, role, created_at';
    const result = await query(sql, [name, email, hashedPassword]);
    return result[0];
}