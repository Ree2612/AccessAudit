import { matchedData, validationResult } from 'express-validator';

export function validate(request, response, next) {
  const errors = validationResult(request);
  if (!errors.isEmpty()) {
    response.status(400).json({
      success: false,
      error: { message: 'Request validation failed.', details: errors.array() }
    });
    return;
  }
  request.body = matchedData(request, { locations: ['body'] });
  next();
}
