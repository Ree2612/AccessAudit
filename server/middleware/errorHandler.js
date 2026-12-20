export function errorHandler(error, _request, response, _next) {
  if (response.headersSent) return;

  if (error.name === 'ValidationError') {
    response.status(400).json({ success: false, error: { message: error.message } });
    return;
  }
  if (error.name === 'CastError') {
    response.status(400).json({ success: false, error: { message: 'Invalid record ID.' } });
    return;
  }
  if (error.code === 11000) {
    response.status(409).json({ success: false, error: { message: 'A record with that value already exists.' } });
    return;
  }

  const status = error.status ?? 500;
  if (status >= 500) console.error(error);
  response.status(status).json({
    success: false,
    error: { message: status >= 500 ? 'Internal server error.' : error.message }
  });
}
