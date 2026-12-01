const { AppError } = require('../errors');

const INVALID_JSON_TYPE = 'entity.parse.failed';
const TOO_LARGE_TYPE = 'entity.too.large';

function notFoundHandler(_req, res) {
  res.status(404).json({ error: 'Not found' });
}

function errorHandler(logger) {
  // Express only treats a function as an error handler when it takes four arguments.
  return function handleError(error, _req, res, _next) {
    if (error instanceof AppError) {
      res.status(error.status).json({ error: error.message });
      return;
    }
    if (error.type === INVALID_JSON_TYPE) {
      res.status(400).json({ error: 'Request body is not valid JSON' });
      return;
    }
    if (error.type === TOO_LARGE_TYPE) {
      res.status(413).json({ error: 'That file is too large' });
      return;
    }
    logger.error(error);
    res.status(500).json({ error: 'Something went wrong' });
  };
}

module.exports = { errorHandler, notFoundHandler };
