// ─── Allowed Roles ────────────────────────────────────────────────────────────
const ALLOWED_ROLES = ['admin', 'user', 'moderator'];

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Validates an email address format.
 * @param {string} email
 * @returns {boolean}
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validates an age value (must be an integer between 1 and 120).
 * @param {*} age
 * @returns {boolean}
 */
function isValidAge(age) {
  const num = Number(age);
  return Number.isInteger(num) && num >= 1 && num <= 120;
}

/**
 * Collects all validation errors for the required user fields.
 * @param {object} body - Request body.
 * @returns {string[]} Array of error messages.
 */
function collectUserErrors(body) {
  const errors = [];
  const { name, email, age, role } = body;

  // name
  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    errors.push('name is required and must be a non-empty string.');
  } else if (name.trim().length < 2 || name.trim().length > 100) {
    errors.push('name must be between 2 and 100 characters.');
  }

  // email
  if (!email || typeof email !== 'string' || email.trim().length === 0) {
    errors.push('email is required.');
  } else if (!isValidEmail(email.trim())) {
    errors.push('email must be a valid email address (e.g. user@example.com).');
  }

  // age
  if (age === undefined || age === null || age === '') {
    errors.push('age is required.');
  } else if (!isValidAge(age)) {
    errors.push('age must be a whole number between 1 and 120.');
  }

  // role (optional, but if provided must be valid)
  if (role && !ALLOWED_ROLES.includes(role)) {
    errors.push(`role must be one of: ${ALLOWED_ROLES.join(', ')}.`);
  }

  return errors;
}

// ─── Full Validation Middleware ───────────────────────────────────────────────

/**
 * Validates all required user fields (for POST and PUT).
 */
function validateUser(req, res, next) {
  const errors = collectUserErrors(req.body);

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed.',
      details: errors,
    });
  }

  next();
}

// ─── Partial Validation Middleware ────────────────────────────────────────────

/**
 * Validates only the fields that are present (for PATCH).
 * At least one field must be provided.
 */
function validatePartialUser(req, res, next) {
  const { name, email, age, role } = req.body;
  const errors = [];

  // At least one field must be present
  const hasFields = [name, email, age, role].some(v => v !== undefined);
  if (!hasFields) {
    return res.status(400).json({
      error: 'Validation failed.',
      details: ['At least one field (name, email, age, role) must be provided for PATCH.'],
    });
  }

  // Validate provided fields only
  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length === 0) {
      errors.push('name must be a non-empty string.');
    } else if (name.trim().length < 2 || name.trim().length > 100) {
      errors.push('name must be between 2 and 100 characters.');
    }
  }

  if (email !== undefined) {
    if (typeof email !== 'string' || email.trim().length === 0) {
      errors.push('email must be a non-empty string.');
    } else if (!isValidEmail(email.trim())) {
      errors.push('email must be a valid email address (e.g. user@example.com).');
    }
  }

  if (age !== undefined) {
    if (!isValidAge(age)) {
      errors.push('age must be a whole number between 1 and 120.');
    }
  }

  if (role !== undefined && !ALLOWED_ROLES.includes(role)) {
    errors.push(`role must be one of: ${ALLOWED_ROLES.join(', ')}.`);
  }

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation failed.', details: errors });
  }

  next();
}

module.exports = { validateUser, validatePartialUser };
