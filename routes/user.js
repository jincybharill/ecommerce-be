const express = require("express");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");
const User = require("../models/user");
const router = express.Router();

router.get("/profile", authenticateToken, async (req, res) => {
  console.log("User Profile Route");
  const user = await User.findById(req.user.id).select("-password");
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  res.status(200).json({ message: "User profile", user: user });
});

router.delete(
  "/delete/:id",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    console.log("User Delete Route");
    try {
      const searchUser = await User.findById(req.params.id);
      if (!searchUser) {
        return res.status(404).json({ message: "User not found" });
      }
      const user = await User.findByIdAndDelete(req.params.id);
      res.status(200).json({ message: "User deleted", user: user });
    } catch (error) {
      return res.status(500).json({ message: "Server error" });
    }
  }
);
module.exports = router;
