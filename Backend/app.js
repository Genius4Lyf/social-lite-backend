import express from "express";
import cors from "cors";
import morgan from "morgan"; // logging
import User from "./src/models/User.js";
import authRoutes from "./src/routes/authRoutes.js";
import profileRoutes from "./src/routes/profileRoutes.js";
import userRoutes from "./src/routes/userRoutes.js";
import postRoutes from "./src/routes/postRoutes.js";
import searchRoutes from "./src/routes/searchRoutes.js";
import notificationRoutes from "./src/routes/notificationRoutes.js";

// import { protect } from "./src/middleware/authMiddleware.js";

// 3. Initialize Express
const app = express();

app.set("trust proxy", 1); // Trust first proxy (usually enough for Render or Heroku)

// 4. Middleware
app.use(cors()); // enable CORS
app.use(express.json()); // parse JSON
app.use(morgan("dev")); // request logging

// 5. Test Route
app.get("/", (req, res) => {
  res.send("Social + Messaging Backend is running!");
});

app.get("/test-db", async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// AUTH ROUTE
app.use("/api/auth", authRoutes);
// PROFILE ROUTES=
app.use("/api/profile", profileRoutes);
// USER ROUTE
app.use("/api/users", userRoutes);
// POST ROUTE
app.use("/api/posts", postRoutes);
// SEARCH ROUTES
app.use("/api/search", searchRoutes);
// NOTIFICATION ROUTES
app.use("/api/notifications", notificationRoutes);

// app.get("/api/protected", protect, (req, res) => {
//   res.json({ message: `Welcome ${req.user.username}, you are authorized!` });
// }); used for an example

// 6. Error Handling Middleware (catch all)
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Something went wrong!" });
});

export default app;
