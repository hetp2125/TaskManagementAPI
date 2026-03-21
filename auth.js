const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-dev-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';

// ─── Generate Token ───────────────────────────────────────────────────────────

/**
 * Creates a signed JWT for the given payload.
 * @param {object} payload - Data to encode in the token.
 * @returns {string} Signed JWT string.
 */
function generateToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

// ─── Authenticate Token Middleware ────────────────────────────────────────────

/**
 * Middleware that validates a Bearer JWT in the Authorization header.
 * Attaches the decoded payload to req.user on success.
 */
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];

  if (!authHeader) {
    return res.status(401).json({
      error: 'Authorization header is missing. Provide "Authorization: Bearer <token>".',
    });
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    return res.status(401).json({
      error: 'Authorization header format must be "Bearer <token>".',
    });
  }

  const token = parts[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token has expired. Please request a new one.' });
    }
    return res.status(403).json({ error: 'Invalid token. Access denied.' });
  }
}

module.exports = { authenticateToken, generateToken };
