import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { createUser, findUserByEmail, findUserById } from '../db.js';
import { authenticateToken, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

const isProduction = process.env.NODE_ENV === 'production';
const SALT_ROUNDS = 10;

// Fail fast on startup instead of silently signing with a guessable fallback
const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET;
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET;
if (!ACCESS_TOKEN_SECRET || !REFRESH_TOKEN_SECRET) {
    throw new Error('ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET must be set');
}

const accessTokenCookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 15 * 60 * 1000 // 15 minutes
};

const refreshTokenCookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
};

function signTokens(user) {
    const payload = { id: user.id, email: user.email, role: user.role };
    const accessToken = jwt.sign(payload, ACCESS_TOKEN_SECRET, {
        expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '15m'
    });
    const refreshToken = jwt.sign(payload, REFRESH_TOKEN_SECRET, {
        expiresIn: process.env.REFRESH_TOKEN_EXPIRY || '7d'
    });
    return { accessToken, refreshToken };
}

// POST /api/auth/register — admin-only, password hashed before storage
router.post('/register', authenticateToken, requireRole('admin'), async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({
                status: 'error',
                message: 'Name, email or password is missing'
            });
        }
        if (role && !['admin', 'member'].includes(role)) {
            return res.status(400).json({
                status: 'error',
                message: "role must be 'admin' or 'member'"
            });
        }

        const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
        const user = await createUser(name, email, passwordHash, role || 'member');

        res.status(201).json({
            status: 'success',
            data: { user }
        });
    } catch (err) {
        if (err.code === '23505') {
            return res.status(409).json({
                status: 'error',
                message: 'User with this email already exists'
            });
        }
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
});

// POST /api/auth/login — cookie-only token delivery (not duplicated in the JSON body)
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                status: 'error',
                message: 'Email and password are required'
            });
        }

        const user = await findUserByEmail(email);
        if (!user) {
            return res.status(401).json({
                status: 'error',
                message: 'Invalid email or password'
            });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordValid) {
            return res.status(401).json({
                status: 'error',
                message: 'Invalid email or password'
            });
        }

        const { accessToken, refreshToken } = signTokens(user);

        res.cookie('accessToken', accessToken, accessTokenCookieOptions);
        res.cookie('refreshToken', refreshToken, refreshTokenCookieOptions);

        const { password_hash, ...userProfile } = user;

        res.status(200).json({
            status: 'success',
            message: 'Login successful',
            data: { user: userProfile } // tokens live only in httpOnly cookies now
        });
    } catch (err) {
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res) => {
    try {
        const refreshToken = req.cookies?.refreshToken;

        if (!refreshToken) {
            return res.status(401).json({
                status: 'error',
                message: 'Refresh token is required.'
            });
        }

        jwt.verify(refreshToken, REFRESH_TOKEN_SECRET, async (err, decodedUser) => {
            if (err) {
                return res.status(403).json({
                    status: 'error',
                    message: 'Invalid or expired refresh token.'
                });
            }

            const user = await findUserById(decodedUser.id);
            if (!user) {
                return res.status(401).json({
                    status: 'error',
                    message: 'User account not found.'
                });
            }

            const { accessToken } = signTokens(user);
            res.cookie('accessToken', accessToken, accessTokenCookieOptions);

            res.status(200).json({
                status: 'success',
                message: 'Access token refreshed successfully'
            });
        });
    } catch (err) {
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
    res.clearCookie('accessToken', accessTokenCookieOptions);
    res.clearCookie('refreshToken', refreshTokenCookieOptions);
    res.status(200).json({
        status: 'success',
        message: 'Logged out successfully'
    });
});

// GET /api/auth/me
router.get('/me', authenticateToken, async (req, res) => {
    try {
        // findUserById must exclude password_hash at the query level
        // e.g. SELECT id, name, email, role, created_at FROM users WHERE id = $1
        const user = await findUserById(req.user.id);
        res.status(200).json({
            status: 'success',
            data: { user }
        });
    } catch (err) {
        res.status(500).json({
            status: 'error',
            message: err.message || 'Internal Server Error'
        });
    }
});

export default router;