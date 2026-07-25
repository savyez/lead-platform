import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { getDb, closeDb, query, execute } from './db.js';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/authRoutes.js';

const app = express();

let appDir = process.cwd();
if (typeof __dirname !== 'undefined') {
    appDir = __dirname;
} else if (import.meta && import.meta.url) {
    appDir = path.dirname(fileURLToPath(import.meta.url));
}

dotenv.config({
    path: path.join(appDir, '.env'),
});

app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);

app.get('/', (req, res) => {
    res.status(200).json({ 
        status: 'success',
        data: {
            name: 'LeadPulse CRM API',
            version: '1.0.0',
            description: 'A CRM API for managing leads and users',
        }
    });
});

export default app;