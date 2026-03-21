const fs = require('fs');
const path = require('path');

// ─── Log File Setup ───────────────────────────────────────────────────────────
const LOG_DIR = path.join(__dirname, '..', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'requests.log');

// Create logs directory if it doesn't exist
if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

/**
 * Formats a log entry as a structured string.
 */
function formatLog(level, message, meta = {}) {
  const timestamp = new Date().toISOString();
  const metaStr = Object.keys(meta).length ? ' ' + JSON.stringify(meta) : '';
  return `[${timestamp}] [${level.toUpperCase()}] ${message}${metaStr}`;
}

/**
 * Appends a line to the log file (non-blocking).
 */
function writeToFile(line) {
  fs.appendFile(LOG_FILE, line + '\n', err => {
    if (err) console.error('Failed to write log:', err.message);
  });
}

// ─── Request Logger Middleware ────────────────────────────────────────────────

/**
 * Logs every incoming request and its response status/duration.
 */
function requestLogger(req, res, next) {
  const start = Date.now();

  // Log on response finish so we capture status code and duration
  res.on('finish', () => {
    const duration = Date.now() - start;
    const meta = {
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip || req.connection.remoteAddress,
      userAgent: req.headers['user-agent'] || 'unknown',
    };

    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
    const line = formatLog(level, `${req.method} ${req.path} ${res.statusCode}`, meta);

    // Always print to console
    console.log(line);

    // Write to file
    writeToFile(line);
  });

  next();
}

// ─── Error Logger Middleware ──────────────────────────────────────────────────

/**
 * Logs unhandled errors before passing them to the error handler.
 */
function errorLogger(err, req, res, next) {
  const meta = {
    method: req.method,
    path: req.path,
    status: err.status || 500,
    message: err.message,
  };

  const line = formatLog('error', 'Unhandled error', meta);
  console.error(line);
  writeToFile(line);

  next(err);
}

module.exports = { requestLogger, errorLogger };
