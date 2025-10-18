import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { isBlacklisted } from "../utils/tokenBlacklist.js"; // add this

export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      token = req.headers.authorization.split(" ")[1];

      // ✅ Check blacklist before verifying
      if (isBlacklisted(token)) {
        return res.status(401).json({ message: "Token expired or logged out" });
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select("-password");
      next();
    } catch (err) {
      res.status(401).json({ message: "Not authorized, token failed" });
    }
  }

  if (!token) {
    res.status(401).json({ message: "Not authorized, no token" });
  }
};
