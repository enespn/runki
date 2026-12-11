class AppError extends Error {
  // `code` is an optional machine-readable string returned to clients as `code`.
  constructor(message, statusCode = 500, code = undefined) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}

// 403 for deactivated (soft-deleted) accounts. Re-activation is manual (users.deactivated_at = NULL).
AppError.accountDeactivated = () =>
  new AppError("This account has been deactivated. Contact support to restore it.", 403, "ACCOUNT_DEACTIVATED");

module.exports = AppError;
