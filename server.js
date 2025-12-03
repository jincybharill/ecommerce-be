require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/database");
const AuthRoute = require("./routes/auth");
const User = require("./models/user");
const UserProfileRoute = require("./routes/user");

const app = express();
console.group("Env", process.env.TEST_VARIABLE);
connectDB();

// CORS configuration
const corsOptions = {
  origin: "http://localhost:4200",
  credentials: true,
  optionsSuccessStatus: 200,
};

app.use(cors(corsOptions));
app.use(express.json());

app.get("/", async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.status(200).json({ users });
});

app.use("/auth", AuthRoute);

app.use("/users", UserProfileRoute);

//Error
app.use((err, req, res, next) => {
  //console.error(err.stack);
  return res.status(500).send("Something broke!");
});

app.listen(3000, () => {
  console.log("Server is running on port 3000");
});
