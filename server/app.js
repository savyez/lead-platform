import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });
dotenv.config({ path: path.join(__dirname, '..', '.env') });

import { serveSwagger, setupSwagger } from './swagger.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import leadRoutes from './routes/leadRoutes.js';

const app = express();

app.use(cors({
    origin: process.env.CLIENT_URL || true,
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());

// Mount Interactive Swagger API Documentation
app.use('/api-docs', serveSwagger, setupSwagger);
app.use('/docs', serveSwagger, setupSwagger);

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/leads', leadRoutes);

app.get('/', (req, res) => {
    res.status(200).json({ 
        status: 'success',
        data: {
            name: 'LeadPulse CRM API',
            version: '1.0.0',
            description: 'A CRM API for managing leads and users',
            documentation: 'http://localhost:3000/api-docs'
        }
    });
});

export default app;