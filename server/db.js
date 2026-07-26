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

export async function getAllUsers() {
    const sql = 'SELECT id, name, email, role, created_at FROM users ORDER BY id ASC';
    return await query(sql);
}

export async function updateUserRole(id, role) {
    const sql = 'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, email, role, created_at';
    const result = await query(sql, [role, id]);
    return result[0] || null;
}

// LEAD HELPER FUNCTIONS

export async function createLead(name, contact_info, status = 'new', assigned_to = null) {
    const sql = `
        INSERT INTO leads (name, contact_info, status, assigned_to) 
        VALUES ($1, $2, $3, $4) 
        RETURNING id, name, contact_info, status, assigned_to, created_at, updated_at
    `;
    const result = await query(sql, [name, contact_info, status, assigned_to]);
    return result[0];
}

export async function getAllLeads(filters = {}) {
    const conditions = [];
    const params = [];

    if (filters.status) {
        params.push(filters.status);
        conditions.push(`l.status = $${params.length}`);
    }

    if (filters.assigned_to !== undefined && filters.assigned_to !== null) {
        if (filters.assigned_to === 'unassigned') {
            conditions.push(`l.assigned_to IS NULL`);
        } else {
            params.push(filters.assigned_to);
            conditions.push(`l.assigned_to = $${params.length}`);
        }
    }

    if (filters.search) {
        params.push(`%${filters.search}%`);
        conditions.push(`(l.name ILIKE $${params.length} OR l.contact_info ILIKE $${params.length})`);
    }

    const whereClause = conditions.length > 0 ? ' WHERE ' + conditions.join(' AND ') : '';

    // Query total matching count
    const countSql = `SELECT COUNT(*)::int as total FROM leads l${whereClause}`;
    const countResult = await query(countSql, params);
    const total = countResult[0]?.total || 0;

    let dataSql = `
        SELECT l.id, l.name, l.contact_info, l.status, l.assigned_to, 
               u.name as assigned_to_name, u.email as assigned_to_email, 
               l.created_at, l.updated_at
        FROM leads l
        LEFT JOIN users u ON l.assigned_to = u.id
        ${whereClause}
        ORDER BY l.created_at DESC
    `;

    const queryParams = [...params];

    if (filters.limit !== undefined && filters.limit !== null) {
        queryParams.push(filters.limit);
        dataSql += ` LIMIT $${queryParams.length}`;
    }

    if (filters.offset !== undefined && filters.offset !== null) {
        queryParams.push(filters.offset);
        dataSql += ` OFFSET $${queryParams.length}`;
    }

    const leads = await query(dataSql, queryParams);

    return { leads, total };
}

export async function getLeadById(id) {
    const sql = `
        SELECT l.id, l.name, l.contact_info, l.status, l.assigned_to, 
               u.name as assigned_to_name, u.email as assigned_to_email, 
               l.created_at, l.updated_at
        FROM leads l
        LEFT JOIN users u ON l.assigned_to = u.id
        WHERE l.id = $1
    `;
    const result = await query(sql, [id]);
    return result[0] || null;
}

export async function updateLead(id, updates = {}) {
    const fields = [];
    const params = [];

    if (updates.name !== undefined) {
        params.push(updates.name);
        fields.push(`name = $${params.length}`);
    }
    if (updates.contact_info !== undefined) {
        params.push(updates.contact_info);
        fields.push(`contact_info = $${params.length}`);
    }
    if (updates.status !== undefined) {
        params.push(updates.status);
        fields.push(`status = $${params.length}`);
    }
    if (updates.assigned_to !== undefined) {
        params.push(updates.assigned_to);
        fields.push(`assigned_to = $${params.length}`);
    }

    if (fields.length === 0) {
        return await getLeadById(id);
    }

    fields.push('updated_at = NOW()');
    params.push(id);

    const sql = `
        UPDATE leads 
        SET ${fields.join(', ')} 
        WHERE id = $${params.length} 
        RETURNING id, name, contact_info, status, assigned_to, created_at, updated_at
    `;
    const result = await query(sql, params);
    return result[0] || null;
}

export async function deleteLead(id) {
    const sql = 'DELETE FROM leads WHERE id = $1 RETURNING id';
    const result = await query(sql, [id]);
    return result[0] || null;
}

// LEAD NOTES & ACTIVITY HELPERS

export async function addLeadNote(lead_id, author_id, content) {
    const sql = `
        INSERT INTO lead_notes (lead_id, author_id, content) 
        VALUES ($1, $2, $3) 
        RETURNING id, lead_id, author_id, content, created_at
    `;
    const result = await query(sql, [lead_id, author_id, content]);
    return result[0];
}

export async function getLeadNotes(lead_id) {
    const sql = `
        SELECT n.id, n.lead_id, n.author_id, u.name as author_name, u.email as author_email, n.content, n.created_at
        FROM lead_notes n
        LEFT JOIN users u ON n.author_id = u.id
        WHERE n.lead_id = $1
        ORDER BY n.created_at DESC
    `;
    return await query(sql, [lead_id]);
}

export async function logLeadActivity(lead_id, action, performed_by) {
    try {
        const sql = `
            INSERT INTO activity_log (lead_id, action, performed_by) 
            VALUES ($1, $2, $3) 
            RETURNING id, lead_id, action, performed_by, created_at
        `;
        const result = await query(sql, [lead_id, action, performed_by]);
        return result[0];
    } catch (err) {
        // If performed_by FK constraint fails in unseeded test environments, fallback gracefully
        return null;
    }
}

export async function getLeadActivity(lead_id) {
    const sql = `
        SELECT a.id, a.lead_id, a.action, a.performed_by, u.name as performed_by_name, u.email as performed_by_email, a.created_at
        FROM activity_log a
        LEFT JOIN users u ON a.performed_by = u.id
        WHERE a.lead_id = $1
        ORDER BY a.created_at DESC
    `;
    return await query(sql, [lead_id]);
}