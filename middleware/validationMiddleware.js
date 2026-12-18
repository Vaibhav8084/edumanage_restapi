const { body, param, query, validationResult } = require('express-validator');
const { UPDATABLE_FIELDS } = require('../models/studentModel');

const ALLOWED_STATUSES = ['Active', 'Inactive', 'Graduated'];

/**
 * Format express-validator errors into a consistent JSON response.
 */
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }

  return res.status(400).json({
    success: false,
    message: 'Validation failed',
    errors: errors.array({ onlyFirstError: true }).map((err) => ({
      field: err.path,
      message: err.msg,
    })),
  });
}

/**
 * Ensure PUT request bodies contain at least one valid updatable field.
 */
function requireAtLeastOneUpdatableField(req, res, next) {
  const bodyKeys = req.body && typeof req.body === 'object' ? Object.keys(req.body) : [];
  const hasValidField = bodyKeys.some((key) => UPDATABLE_FIELDS.includes(key));

  if (!hasValidField) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: [
        {
          field: 'body',
          message: `At least one updatable field is required (${UPDATABLE_FIELDS.join(', ')})`,
        },
      ],
    });
  }

  return next();
}

/**
 * Build shared field validation rules for both student creation and updates.
 * @param {boolean} isUpdate
 */
function buildStudentBodyRules(isUpdate) {
  const requiredOrOptional = (chain, fieldLabel) =>
    isUpdate
      ? chain.optional()
      : chain.notEmpty().withMessage(`${fieldLabel} is required`);

  return [
    requiredOrOptional(body('student_id').trim(), 'Student ID')
      .isLength({ min: 2, max: 20 })
      .withMessage('Student ID must be between 2 and 20 characters')
      .matches(/^[A-Za-z0-9_-]+$/)
      .withMessage('Student ID may only contain letters, numbers, hyphens, and underscores'),

    requiredOrOptional(body('full_name').trim(), 'Full name')
      .isLength({ min: 2, max: 100 })
      .withMessage('Full name must be between 2 and 100 characters'),

    requiredOrOptional(body('email').trim(), 'Email')
      .isLength({ max: 100 })
      .withMessage('Email must not exceed 100 characters')
      .isEmail()
      .withMessage('Please provide a valid email address')
      .toLowerCase(),

    body('phone')
      .optional({ values: 'null' })
      .trim()
      .isLength({ min: 7, max: 15 })
      .withMessage('Phone number must be between 7 and 15 characters')
      .matches(/^[+]?[0-9\s-]+$/)
      .withMessage('Phone number format is invalid'),

    body('gender')
      .optional({ values: 'null' })
      .trim()
      .isLength({ min: 1, max: 20 })
      .withMessage('Gender must be between 1 and 20 characters'),

    requiredOrOptional(body('department').trim(), 'Department')
      .isLength({ min: 2, max: 100 })
      .withMessage('Department must be between 2 and 100 characters'),

    requiredOrOptional(body('course').trim(), 'Course')
      .isLength({ min: 2, max: 100 })
      .withMessage('Course must be between 2 and 100 characters'),

    body('semester')
      .optional({ values: 'null' })
      .isInt({ min: 1, max: 12 })
      .withMessage('Semester must be an integer between 1 and 12')
      .toInt(),

    body('academic_year')
      .optional({ values: 'null' })
      .trim()
      .isLength({ min: 4, max: 20 })
      .withMessage('Academic year must be between 4 and 20 characters'),

    body('enrollment_date')
      .optional({ values: 'null' })
      .isISO8601({ strict: true, strictSeparator: true })
      .withMessage('Enrollment date must be a valid date in YYYY-MM-DD format'),

    body('status')
      .optional()
      .trim()
      .isIn(ALLOWED_STATUSES)
      .withMessage(`Status must be one of: ${ALLOWED_STATUSES.join(', ')}`),
  ];
}

const validateStudentIdParam = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Student ID parameter must be a positive integer')
    .toInt(),
  handleValidationErrors,
];

const createStudentValidation = [
  ...buildStudentBodyRules(false),
  handleValidationErrors,
];

const updateStudentValidation = [
  requireAtLeastOneUpdatableField,
  ...buildStudentBodyRules(true),
  handleValidationErrors,
];

const listStudentsValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be an integer between 1 and 100')
    .toInt(),
  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query must not exceed 100 characters'),
  query('department')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Department filter must not exceed 100 characters'),
  query('status')
    .optional()
    .trim()
    .isIn(ALLOWED_STATUSES)
    .withMessage(`Status filter must be one of: ${ALLOWED_STATUSES.join(', ')}`),
  handleValidationErrors,
];

module.exports = {
  validateStudentIdParam,
  createStudentValidation,
  updateStudentValidation,
  listStudentsValidation,
};
