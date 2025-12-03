const { verifyAccessToken } = require("../util/jwt");

async function authenticateToken(req, res, next) {
  try {
    console.log("Authenticating token", req.headers);
    const authHeader = req?.headers?.authorization;
    if (!authHeader) {
      return res
        .status(401)
        .json({ status: "Failure", message: "No token provided" });
    }
    const token = authHeader && authHeader.split(" ")[1];
    if (!token) {
      return res
        .status(401)
        .json({ status: "Failure", message: "No token provided" });
    }
    const decodedData = await verifyAccessToken(token);
    req.user = decodedData;
    console.log("Token authenticated:", req.user);
    next();
  } catch (err) {
    next({ status: "Failure", error: "Authentication failed" });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    try {
      const userRole = req.user.role;
      if (!allowedRoles.includes(userRole)) {
        return res.status(403).json({
          status: "Failure",
          message: "No Access, Access denied",
          role: userRole,
        });
      }
      next();
    } catch (err) {
      next({ status: "Failure", error: "Authorization failed" });
    }
  };
}

module.exports = { authenticateToken, authorizeRoles };
