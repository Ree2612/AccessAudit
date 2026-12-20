export function notFound(message = 'Record not found.') {
  const error = new Error(message);
  error.status = 404;
  return error;
}

export function pagination(request) {
  const page = Math.max(Number.parseInt(request.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(Number.parseInt(request.query.limit, 10) || 20, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
}

export function sendList(response, data, total, page, limit) {
  response.json({
    success: true,
    data,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  });
}
