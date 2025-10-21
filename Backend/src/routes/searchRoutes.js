import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  searchUsers,
  searchPosts,
  suggestUsers,
} from "../controllers/searchController.js";

const router = express.Router();

router.get("/users", protect, searchUsers);
router.get("/posts", protect, searchPosts);
router.get("/suggestions", protect, suggestUsers);

export default router;
