"use strict";

// E-mail/password auth: nullable google_sub, password_hash, email_verified, lower-case unique e-mails
// and the email_codes table (verification / password reset codes, stored hashed).
const run = async (queryInterface, statements) => {
  await queryInterface.sequelize.transaction(async (transaction) => {
    for (const sql of statements) await queryInterface.sequelize.query(sql, { transaction });
  });
};

module.exports = {
  async up(queryInterface) {
    await run(queryInterface, [
      "ALTER TABLE users ALTER COLUMN google_sub DROP NOT NULL",
      "ALTER TABLE users ADD COLUMN password_hash TEXT",
      "ALTER TABLE users ADD COLUMN email_verified BOOLEAN NOT NULL DEFAULT false",
      "UPDATE users SET email = lower(btrim(email)), email_verified = true",
      "CREATE UNIQUE INDEX users_email_lower_unique ON users (lower(email))",
      `CREATE TYPE "enum_email_codes_purpose" AS ENUM ('verify_email', 'reset_password')`,
      `CREATE TABLE email_codes (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
        purpose "enum_email_codes_purpose" NOT NULL,
        code_hash VARCHAR(64) NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        consumed_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`,
      "CREATE INDEX email_codes_user_purpose_created_idx ON email_codes (user_id, purpose, created_at DESC)",
    ]);
  },

  async down(queryInterface) {
    await run(queryInterface, [
      "DROP TABLE email_codes",
      'DROP TYPE "enum_email_codes_purpose"',
      "DROP INDEX users_email_lower_unique",
      "DELETE FROM users WHERE google_sub IS NULL",
      "ALTER TABLE users DROP COLUMN email_verified",
      "ALTER TABLE users DROP COLUMN password_hash",
      "ALTER TABLE users ALTER COLUMN google_sub SET NOT NULL",
    ]);
  },
};
