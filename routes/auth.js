const express = require("express");
const router = express.Router();
const User = require("../models/user");
const RefreshToken = require("../models/refreshToken");
const { verifyPassword, HashPassword } = require("../util/utils");
const { body, validationResult } = require("express-validator");
const {
  generateAccessTokens,
  generateRefreshTokens,
  verifyRefreshToken,
} = require("../util/jwt");
const { MyEventEmitter } = require("../util/event-emmiter");

router.post(
  "/login",
  [body("email").isEmail().normalizeEmail(), body("password").notEmpty()],
  async (req, res) => {
    try {
      console.log("Login route");
      // Validate input
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password } = req.body;
      const existingUSer = await User.findOne({ email }).select("+password");
      console.log(existingUSer);
      if (!existingUSer) {
        return res.status(400).json({ message: "User not found" });
      }
      if (await verifyPassword(password, existingUSer.password)) {
        // Generate tokens
        const accessToken = await generateAccessTokens(existingUSer);
        const refreshToken = await generateRefreshTokens(existingUSer);
        console.log("Tokens", accessToken, refreshToken);
        const myEvent = new MyEventEmitter();

        await RefreshToken.create({
          userId: existingUSer._id.toString(),
          token: refreshToken,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        });

        myEvent.on("userLoggedIn", (user) => {
          console.log(`User Logged in: ${user.email}`);
        });

        myEvent.userLoggedIn(existingUSer);

        //Set cookie for browser (can't access from browser)
        res.cookie("refreshToken", refreshToken, {
          httpOnly: true, // Cannot be accessed by JavaScript
          secure: false, //process.env.NODE_ENV === "production", // HTTPS only in production
          sameSite: "strict", // CSRF protection
          maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        });

        //send response with token
        return res.status(200).json({
          accessToken,
          message: "Login successful",
          user: existingUSer,
        });
      } else {
        return res.status(400).json({ message: "Invalid credentials" });
      }
    } catch (error) {
      return res.status(500).json({ message: "Server error" });
    }
  }
);

router.post(
  "/register",
  // Validation middleware (express-validator)
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("email")
      .isEmail()
      .normalizeEmail()
      .withMessage("Valid email is required"),
    body("password")
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters")
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage("Password must contain uppercase, lowercase, and number"),
  ],
  async (req, res) => {
    console.log("Register route hit");
    try {
      // Check validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const { name, email, password } = req.body;
      let hashPassword = await HashPassword(password);
      const existingUSer = await User.findOne({ email });
      if (existingUSer) {
        return res.status(400).json({ message: "User already exists" });
      } else {
        const result = await User.create({
          name,
          email,
          password: hashPassword,
        });
        return res
          .status(201)
          .json({ message: "User registered successfully", user: result });
      }
    } catch (error) {
      return res.status(500).json({ message: "Server error" });
    }
  }
);

router.post("/refresh-token", async (req, res) => {
  try {
    const refreshToken = req.body.refreshToken;
    const decoded = await verifyRefreshToken(refreshToken);
    const storedToken = await RefreshToken.findOne({
      token: refreshToken,
      userId: decoded.userId,
      isRevoked: false,
      expiresAt,
    });
    if (!storedToken) {
      return res.status(401).json({ message: "Invalid refresh token" });
    }
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }
    const newAccessToken = await generateAccessTokens(user);
    return res.status(200).json({ success: true, accessToken: newAccessToken });
  } catch (error) {
    return res.status(401).json({ message: "Invalid refresh token" });
  }
});

router.post("/logout", async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    if (refreshToken) {
      await RefreshToken.deleteOne({ token: refreshToken });
    }
    res.clearCookie("refreshToken");
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
