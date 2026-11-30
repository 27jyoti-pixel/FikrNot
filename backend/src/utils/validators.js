const { body, param, query } = require('express-validator');
const { CATEGORIES, ROLES, MODERATION_ACTION, CLAIM_STATUS } = require('../constants');
const {
  EMAIL_VALIDATION_MESSAGE,
  PASSWORD_VALIDATION_MESSAGE,
  isRegistrationEmailValid,
  isRegistrationPasswordValid
} = require('./registrationValidation');
const {
  isPhoneValid,
  isStudentIdValid,
  isRoomNumberValid,
  isCourseValid,
  isDepartmentValid,
  isYearValid
} = require('./registrationFields');
const reportItemValidation = import('../../../shared/itemValidation.mjs');

const registerValidator = [
  body('name').notEmpty().withMessage('Name is required'),
  body('email')
    .isEmail()
    .withMessage(EMAIL_VALIDATION_MESSAGE)
    .bail()
    .custom(isRegistrationEmailValid)
    .withMessage(EMAIL_VALIDATION_MESSAGE),
  body('password')
    .custom(isRegistrationPasswordValid)
    .withMessage(PASSWORD_VALIDATION_MESSAGE),
  body('role').optional().isIn([ROLES.STUDENT]).withMessage('Public registration is allowed for Student role only'),
  body('phone')
    .optional({ values: 'undefined' })
    .custom((phone) => phone === '' || isPhoneValid(phone))
    .withMessage('Phone number must contain exactly 10 digits.'),
  body('studentId')
    .notEmpty()
    .withMessage('Student ID is required.')
    .bail()
    .custom(isStudentIdValid)
    .withMessage('Student ID may contain only letters and numbers.'),
  body('roomNumber')
    .optional({ values: 'undefined' })
    .custom((roomNumber) => roomNumber === '' || isRoomNumberValid(roomNumber))
    .withMessage('Room number must contain exactly 3 digits.'),
  body('course')
    .notEmpty()
    .withMessage('Course is required.')
    .bail()
    .custom(isCourseValid)
    .withMessage('Choose a supported course.'),
  body('department')
    .notEmpty()
    .withMessage('Department is required.')
    .bail()
    .custom((department, { req }) => isDepartmentValid(req.body.course, department))
    .withMessage('Choose a department supported by the selected course.'),
  body('year')
    .custom(isYearValid)
    .withMessage('Academic year must be a positive whole number using digits only.'),
  body('hostelId').isMongoId().withMessage('Valid Hostel ID is required'),
];

const loginValidator = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required')
];

const reportValidator = [
  body('category')
    .isIn(CATEGORIES)
    .withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`)
    .bail()
    .custom(async (category, { req }) => {
      const { validateItemCategory } = await reportItemValidation;
      const result = validateItemCategory(req.body.itemName, category, CATEGORIES);
      if (!result.valid) throw new Error(result.message);
      return true;
    }),
  body('itemName')
    .trim()
    .notEmpty()
    .withMessage('Item name is required')
    .bail()
    .custom(async (itemName) => {
      const { validateItemNameQuality } = await reportItemValidation;
      const result = validateItemNameQuality(itemName);
      if (!result.valid) throw new Error(result.message);
      return true;
    }),
  body('brand')
    .optional({ values: 'undefined' })
    .trim()
    .custom(async (brand) => {
      const { validateOptionalBrandQuality } = await reportItemValidation;
      const result = validateOptionalBrandQuality(brand);
      if (!result.valid) throw new Error(result.message);
      return true;
    }),
  body('location').isObject().withMessage('Location is required'),
  body('location.area').trim().notEmpty().withMessage('Location area is required'),
  body('location.coordinates')
    .optional()
    .isArray({ min: 2, max: 2 })
    .withMessage('Location coordinates must be an array of [longitude, latitude]'),
  body('location.coordinates')
    .optional()
    .custom((coordinates) => {
      if (!Array.isArray(coordinates) || coordinates.length !== 2) return true;
      const [longitude, latitude] = coordinates.map(Number);
      return Number.isFinite(longitude) && Number.isFinite(latitude) &&
        Math.abs(longitude) <= 180 && Math.abs(latitude) <= 90;
    })
    .withMessage('Coordinates must be valid [longitude, latitude] values'),
  body('location.coordinates.*').optional().isNumeric().withMessage('Coordinates must be numeric')
];

const claimValidator = [
  body('foundReportId').isMongoId().withMessage('Valid Found Report ID is required'),
  body('evidence').notEmpty().withMessage('Claim evidence description is required')
];

const claimReviewValidator = [
  body('status').isIn([CLAIM_STATUS.UNDER_VERIFICATION, CLAIM_STATUS.APPROVED, CLAIM_STATUS.REJECTED]).withMessage('Status must be UNDER_VERIFICATION, APPROVED or REJECTED'),
  body('rejectionReason')
    .if(body('status').equals(CLAIM_STATUS.REJECTED))
    .notEmpty()
    .withMessage('Rejection reason is required when rejecting a claim')
];

const claimRequestInfoValidator = [
  body('infoRequestedReason').notEmpty().withMessage('Reason for requesting information is required')
];

const moderationValidator = [
  body('action').isIn(Object.values(MODERATION_ACTION)).withMessage(`Action must be one of: ${Object.values(MODERATION_ACTION).join(', ')}`),
  body('reason').notEmpty().withMessage('Moderation reason is required')
];

const userStatusValidator = [
  body('isActive').isBoolean().withMessage('isActive must be a boolean value')
];

const mongoIdParamValidator = (paramName = 'id') => [
  param(paramName).isMongoId().withMessage(`Invalid Mongo ID in parameter '${paramName}'`)
];

module.exports = {
  registerValidator,
  loginValidator,
  reportValidator,
  claimValidator,
  claimReviewValidator,
  claimRequestInfoValidator,
  moderationValidator,
  userStatusValidator,
  mongoIdParamValidator
};
