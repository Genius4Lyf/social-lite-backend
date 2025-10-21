import Post from "../models/Post.js";
import User from "../models/User.js";
import { createNotification } from "../utils/createNotification.js";

// Create post
// POST /api/posts
export const createPost = async (req, res) => {
  try {
    let { content, media = [], tags = [] } = req.body;

    if (typeof media === "string") {
      try {
        media = JSON.parse(media);
      } catch (error) {
        media = [];
      }
    }

    if (!content && (!media || media.length === 0)) {
      return res
        .status(400)
        .json({ message: "Post must have content or media." });
    }

    const user = await User.findById(req.user._id);

    const post = new Post({
      author: req.user._id || req.user.id,
      content,
      media,
      tags,
      segment: user.segment,
    });

    const saved = await post.save();
    await saved.populate("author", "username profilePicture");
    res.status(201).json(saved);
  } catch (err) {
    console.error("createPost error:", err);
    res.status(500).json({ message: "Server error creating post." });
  }
};

// @desc Get a single post by ID
// @route GET /api/posts/:id
// @access Public or Private
export const getPost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate("author", "username profilePicture")
      .populate("comments.user", "username profilePicture");

    if (!post || post.isDeleted)
      return res.status(404).json({ message: "Post not found" });
    res.json(post);
  } catch (err) {
    console.error("getPost error:", err);
    res.status(500).json({ message: "Server error fetching post." });
  }
};

// @desc Get all posts by a specific user
// @route GET /api/posts/user/:userId
// @access Public or Private (depending on your privacy logic)
export const getAllPosts = async (req, res) => {
  try {
    const posts = await Post.find({ author: req.params.userId })
      .populate("author", "fullname username avatar")
      .sort({ createdAt: -1 });

    res.status(200).json(posts);
  } catch (err) {
    console.error("getAllPosts error:", err);
    res.status(500).json({ message: "Server error fetching user posts" });
  }
};

// Delete post (soft delete)
// DELETE /api/posts/:id
export const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post || post.isDeleted)
      return res.status(404).json({ message: "Post not found" });

    // only author can delete
    const userId = String(req.user._id || req.user.id);
    if (String(post.author) !== userId) {
      return res
        .status(403)
        .json({ message: "Not authorized to delete this post" });
    }

    post.isDeleted = true;
    await post.save();
    res.json({ message: "Post deleted" });
  } catch (err) {
    console.error("deletePost error:", err);
    res.status(500).json({ message: "Server error deleting post." });
  }
};

// Like post
// POST /api/posts/:id/like
export const likePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const userId = req.user.id;

    // Check if already liked
    if (post.likes.includes(userId)) {
      // Unlike
      post.likes = post.likes.filter((id) => id.toString() !== userId);
      await post.save();
      return res.status(200).json({ message: "Post unliked" });
    }

    // Like
    post.likes.push(userId);
    await post.save();

    // Create notification for the post owner
    if (post.user.toString() !== userId) {
      const user = await User.findById(userId);
      await Notification.create({
        user: post.user, // receiver
        sender: userId, // sender
        message: `${user.fullName || user.username} liked your post.`,
        type: "like",
        entityId: post._id,
      });
    }

    return res.status(200).json({ message: "Post liked" });
  } catch (err) {
    console.error("Error in likePost:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// Unlike post
// POST /api/posts/:id/unlike
export const unlikePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post || post.isDeleted)
      return res.status(404).json({ message: "Post not found" });

    const userId = String(req.user._id || req.user.id);
    if (!post.likes.map(String).includes(userId))
      return res.status(400).json({ message: "Not liked yet" });

    // Remove like
    post.likes = post.likes.filter((id) => String(id) !== userId);
    await post.save();

    // 🧹 Delete related "like" notification if it exists
    await Notification.findOneAndDelete({
      recipient: post.author,
      sender: req.user._id,
      type: "like",
      entityId: post._id,
      entityType: "Post",
    });

    res.json({ likesCount: post.likes.length });
  } catch (err) {
    console.error("unlikePost error:", err);
    res.status(500).json({ message: "Server error unliking post." });
  }
};
// Add comment
// POST /api/posts/:id/comment
export const addComment = async (req, res) => {
  try {
    const userId = req.user._id;
    const { id: postId } = req.params; // fixed here
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: "Comment text is required" });
    }

    const post = await Post.findById(postId).populate("author", "username");

    if (!post) return res.status(404).json({ message: "Post not found" });

    const newComment = {
      user: userId,
      text,
      createdAt: new Date(),
    };

    post.comments.push(newComment);
    await post.save();

    // 🔔 Notify post author (but not if the commenter is the author)
    await createNotification({
      recipient: post.author._id,
      sender: userId,
      type: "comment",
      message: `${req.user.username} commented on your post.`,
      entityId: post._id,
      entityType: "Post",
    });

    res.status(201).json({
      message: "Comment added successfully",
      comment: newComment,
    });
  } catch (err) {
    console.error("addComment error:", err);
    res.status(500).json({ message: "Server error adding comment" });
  }
};

// Add comment
// POST /api/posts/:id/edit-comment
export const editComment = async (postId, commentId, newText) => {
  const post = await Post.findOneAndUpdate(
    { _id: postId, "comments._id": commentId },
    { $set: { "comments.$.text": newText } },
    { new: true }
  );

  return post;
};

// Remove comment (author of comment or post author)
// DELETE /api/posts/:postId/comment/:commentId
export const removeComment = async (req, res) => {
  try {
    const { postId, commentId } = req.params;
    const post = await Post.findById(postId);
    if (!post || post.isDeleted)
      return res.status(404).json({ message: "Post not found" });

    const comment = post.comments.id(commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    const userId = String(req.user._id || req.user.id);
    const isCommentAuthor = String(comment.user) === userId;
    const isPostAuthor = String(post.author) === userId;
    if (!isCommentAuthor && !isPostAuthor)
      return res
        .status(403)
        .json({ message: "Not authorized to remove comment" });

    comment.remove();
    await post.save();
    res.json({ message: "Comment removed" });
  } catch (err) {
    console.error("removeComment error:", err);
    res.status(500).json({ message: "Server error removing comment." });
  }
};

// Get feed (posts by followed users + own posts), paginated
// GET /api/posts/feed?page=1&limit=20
export const getFeed = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || "1", 10));
    const limit = Math.min(50, parseInt(req.query.limit || "20", 10));
    const skip = (page - 1) * limit;

    const currentUser = await User.findById(req.user._id || req.user.id).select(
      "following"
    );
    const followIds = (currentUser.following || []).map((id) => id.toString());
    followIds.push(String(req.user._id || req.user.id)); // include own posts

    const posts = await Post.find({
      author: { $in: followIds },
      isDeleted: false,
    })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("author", "username profilePicture")
      .populate("comments.user", "username profilePicture");

    res.json({ page, limit, posts });
  } catch (err) {
    console.error("getFeed error:", err);
    res.status(500).json({ message: "Server error fetching feed." });
  }
};
