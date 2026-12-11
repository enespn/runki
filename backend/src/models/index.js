const { Sequelize } = require("sequelize");
const sequelize = require("../config/database");

const db = { sequelize, Sequelize };

db.User = require("./User")(sequelize);
db.Path = require("./Path")(sequelize);
db.Run = require("./Run")(sequelize);

db.RefreshToken = require("./RefreshToken")(sequelize);
db.EmailCode = require("./EmailCode")(sequelize);

db.User.hasMany(db.RefreshToken, { foreignKey: "user_id", onDelete: "CASCADE" });
db.RefreshToken.belongsTo(db.User, { foreignKey: "user_id" });
db.User.hasMany(db.EmailCode, { foreignKey: "user_id", onDelete: "CASCADE" });
db.EmailCode.belongsTo(db.User, { foreignKey: "user_id" });
db.User.hasMany(db.Path, { foreignKey: "user_id", onDelete: "CASCADE" });
db.Path.belongsTo(db.User, { foreignKey: "user_id" });
db.Path.hasMany(db.Run, { foreignKey: "path_id", onDelete: "CASCADE" });
db.Run.belongsTo(db.Path, { foreignKey: "path_id" });
db.User.hasMany(db.Run, { foreignKey: "user_id", onDelete: "CASCADE" });
db.Run.belongsTo(db.User, { foreignKey: "user_id" });

module.exports = db;
