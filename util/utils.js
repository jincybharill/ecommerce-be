const bcrypt = require("bcryptjs");

async function HashPassword(password) {
  const salt = 12;
  const hashedPassword = await bcrypt.hash(password, salt);
  return hashedPassword;
}

async function verifyPassword(password, hashedPassword) {
  const status = await bcrypt.compare(password, hashedPassword);
  return status;
}

module.exports = { HashPassword, verifyPassword };
