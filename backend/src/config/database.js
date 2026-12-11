const { Sequelize } = require("sequelize");
const { db } = require("./env");
const { SSL_OPTIONS } = require("./dbEnv");

const sequelize = new Sequelize(db.name, db.user, db.password, {
  host: db.host,
  port: db.port,
  dialect: "postgres",
  logging: false,
  ...(db.ssl ? { dialectOptions: { ssl: SSL_OPTIONS } } : {}),
});

module.exports = sequelize;
