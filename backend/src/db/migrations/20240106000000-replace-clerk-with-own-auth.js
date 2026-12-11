"use strict";

// Replaces Clerk string user ids with UUID users (Google sign-in + own JWT sessions).
// DESTRUCTIVE: existing users, paths and runs are deleted (dev data only; ids cannot be mapped).
const createUsersV1 = `CREATE TABLE users (
  id VARCHAR(255) PRIMARY KEY, first_name VARCHAR(255) NOT NULL, last_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE, role VARCHAR(16) NOT NULL DEFAULT 'user'
)`;

const createUsersV2 = `CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  google_sub VARCHAR(255) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  avatar_url TEXT,
  role VARCHAR(16) NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
)`;

const userFkIndexes = (type) => [
  `ALTER TABLE paths ADD COLUMN user_id ${type} NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE`,
  "CREATE INDEX paths_user_id_idx ON paths (user_id)",
  `ALTER TABLE runs ADD COLUMN user_id ${type} NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE`,
  "CREATE INDEX runs_user_id_idx ON runs (user_id)",
  "CREATE UNIQUE INDEX runs_user_id_client_id_unique ON runs (user_id, client_id) WHERE client_id IS NOT NULL",
  "CREATE INDEX runs_user_id_started_at_id_idx ON runs (user_id, started_at DESC, id DESC)",
];

const run = async (queryInterface, statements) => {
  await queryInterface.sequelize.transaction(async (transaction) => {
    for (const sql of statements) await queryInterface.sequelize.query(sql, { transaction });
  });
};

module.exports = {
  async up(queryInterface) {
    await run(queryInterface, [
      "DELETE FROM runs",
      "DELETE FROM paths",
      // Dropping the columns also drops their FK constraints and indexes.
      "ALTER TABLE runs DROP COLUMN user_id",
      "ALTER TABLE paths DROP COLUMN user_id",
      "DROP TABLE users",
      'DROP TYPE IF EXISTS "enum_users_role"',
      createUsersV2,
      ...userFkIndexes("UUID"),
      `CREATE TABLE refresh_tokens (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
        token_hash VARCHAR(64) NOT NULL UNIQUE,
        expires_at TIMESTAMPTZ NOT NULL,
        revoked_at TIMESTAMPTZ,
        replaced_by_id UUID,
        user_agent VARCHAR(512),
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`,
      "CREATE INDEX refresh_tokens_user_id_idx ON refresh_tokens (user_id)",
      "CREATE INDEX refresh_tokens_expires_at_idx ON refresh_tokens (expires_at)",
    ]);
  },

  async down(queryInterface) {
    await run(queryInterface, [
      "DROP TABLE refresh_tokens",
      "DELETE FROM runs",
      "DELETE FROM paths",
      "ALTER TABLE runs DROP COLUMN user_id",
      "ALTER TABLE paths DROP COLUMN user_id",
      "DROP TABLE users",
      createUsersV1,
      ...userFkIndexes("VARCHAR(255)"),
    ]);
  },
};
