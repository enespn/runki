// Body-parser / http-errors problems that are the client's fault, mapped to stable messages.
const BODY_ERRORS = {
  "entity.parse.failed": [400, "Invalid JSON body."],
  "entity.too.large": [413, "Request body is too large."],
  "encoding.unsupported": [415, "Unsupported content encoding."],
  "charset.unsupported": [415, "Unsupported charset."],
  "request.aborted": [400, "Request aborted."],
  "request.size.invalid": [400, "Invalid request size."],
  "stream.encoding.set": [400, "Invalid request body."],
};

// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, next) => {
  if (err.isOperational) {
    return res.status(err.statusCode).json({ success: false, message: err.message, ...(err.code ? { code: err.code } : {}) });
  }
  const mapped = BODY_ERRORS[err.type];
  if (mapped) return res.status(mapped[0]).json({ success: false, message: mapped[1] });
  // Any other client error raised by middleware (http-errors): keep its 4xx status, no stack trace logged.
  const status = err.status || err.statusCode;
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    return res.status(status).json({ success: false, message: status === 400 ? "Bad request." : "Request rejected." });
  }
  console.error(err);
  return res.status(500).json({ success: false, message: "Server Error" });
};
