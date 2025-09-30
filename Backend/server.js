// 1. Import packages
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import morgan from "morgan"; // logging
import connectDB from "./src/config/db.js";
import User from "./src/models/User.js";

// 2. Load environment variables
dotenv.config();

// 3. Initialize Express
const app = express();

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

// 6. Error Handling Middleware (catch all)
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Something went wrong!" });
});

connectDB(); // connect to MongoDB

// 7. Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
