import jwt from 'jsonwebtoken';

/**
 * Validates the JWT access token from cookies or Authorization header.
 */
export function isAuthenticated(req, res, next) {
    const tokenFromCookie = req.cookies ? req.cookies.accessToken : null;
    const authHeader = req.headers['authorization'];
    const tokenFromHeader = authHeader && authHeader.split(' ')[1];

    const token = tokenFromCookie || tokenFromHeader;

    if (!token) {
        return res.status(401).json({
            status: 'error',
            message: 'Access token is required. Please login.'
        });
    }

    jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, decodedUser) => {
        if (err) {
            return res.status(401).json({
                status: 'error',
                message: 'Invalid or expired access token.'
            });
        }

        req.user = decodedUser;
        next();
    });
}

// Alias for backward compatibility
export const authenticateToken = isAuthenticated;

/**
 * Checks if the authenticated user has the 'admin' role in token payload.
 */
export function isAdmin(req, res, next) {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({
            status: 'error',
            message: 'Access denied. Admin role required.'
        });
    }
    next();
}

/**
 * Custom role checker accepting one or more allowed roles.
 */
export function requireRole(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                status: 'error',
                message: 'You do not have permission to perform this action.'
            });
        }
        next();
    };
}