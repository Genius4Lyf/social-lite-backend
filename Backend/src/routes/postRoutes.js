import express from "express";
import {
  createPost,
  getPost,
  deletePost,
  likePost,
  unlikePost,
  addComment,
  removeComment,
  getFeed,
  editComment,
  getAllPosts,
} from "../controllers/postController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, createPost);
router.get("/feed", protect, getFeed);
router.get("/:id", protect, getPost);
router.get("/user/:userId", protect, getAllPosts);
router.delete("/:id", protect, deletePost);

router.post("/:id/like", protect, likePost);
router.post("/:id/unlike", protect, unlikePost);

router.post("/:id/comment", protect, addComment);
router.patch("/:id/comment", protect, editComment);
router.delete("/:postId/comment/:commentId", protect, removeComment);

export default router;
