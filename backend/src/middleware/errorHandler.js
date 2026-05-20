export function errorHandler(err, req, res, next) {
  console.error(`[${req.method} ${req.path}]`, err.message)

  if (err.name === 'ValidationError') {
    return res.status(400).json({ success: false, error: err.message })
  }

  if (err.name === 'UnauthorizedError' || err.status === 401) {
    return res.status(401).json({ success: false, error: 'Unauthorized' })
  }

  res.status(err.status || 500).json({
    success: false,
    error: process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message
  })
}
