import User from "../models/User.js";
import Post from "../models/Post.js";
import mongoose from "mongoose";

// Helper: sanitize and parse pagination params
const parsePagination = (req) => {
  const page = Math.max(1, parseInt(req.query.page || "1", 10));
  const limit = Math.min(
    50,
    Math.max(5, parseInt(req.query.limit || "20", 10))
  );
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

// @desc Search users by username or name (text search fallback)
// @route GET /api/search/users?q=dan&page=1&limit=20
// @access Private (or Public if you prefer)
export const searchUsers = async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    if (!q)
      return res.status(400).json({ message: "Query param q is required" });

    const { page, limit, skip } = parsePagination(req);
    const usernameRegex = new RegExp(`^${q}`, "i");

    // Regex-based search only (no $text)
    const filter = {
      $or: [
        { username: { $regex: usernameRegex } },
        { name: { $regex: usernameRegex } },
      ],
    };

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("username name profilePicture bio followers")
        .sort({ followers: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    res.json({ page, limit, total, results: users });
  } catch (err) {
    console.error("searchUsers error:", err);
    res.status(500).json({ message: "Server error searching users" });
  }
};

// @desc Search posts by content or tags
// @route GET /api/search/posts?q=hello&page=1&limit=20
// @access Private or Public
export const searchPosts = async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    if (!q)
      return res.status(400).json({ message: "Query param q is required" });

    const { page, limit, skip } = parsePagination(req);
    const terms = q.split(/\s+/).map((t) => t.toLowerCase());

    let posts = [];
    let total = 0;

    // 1️⃣ Try text search first
    try {
      posts = await Post.find({
        $text: { $search: q },
        isDeleted: false,
      })
        .populate("author", "username profilePicture")
        .sort({ score: { $meta: "textScore" }, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      total = await Post.countDocuments({
        $text: { $search: q },
        isDeleted: false,
      });
    } catch (textErr) {
      console.warn("Text search failed, falling back to tag search:", textErr);
    }

    // 2️⃣ If text search failed or found nothing, fallback to tag search
    if (!posts.length) {
      posts = await Post.find({
        tags: { $in: terms },
        isDeleted: false,
      })
        .populate("author", "username profilePicture")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

      total = await Post.countDocuments({
        tags: { $in: terms },
        isDeleted: false,
      });
    }

    res.json({ page, limit, total, results: posts });
  } catch (err) {
    console.error("searchPosts error:", err);
    res.status(500).json({ message: "Server error searching posts" });
  }
};

// @desc Suggest users to follow
// @route GET /api/search/suggestions?limit=10
// @access Private
export const suggestUsers = async (req, res) => {
  try {
    const currentUserId = req.user._id || req.user.id;
    const limit = Math.min(
      50,
      Math.max(5, parseInt(req.query.limit || "10", 10))
    );

    const me = await User.findById(currentUserId).select("following followers");
    const followingIds = (me.following || []).map(String);

    const secondDegree = await User.aggregate([
      { $match: { _id: { $in: me.following || [] } } },
      { $unwind: "$following" },
      {
        $group: {
          _id: "$following",
          count: { $sum: 1 },
        },
      },
      {
        $match: {
          _id: {
            $nin: [
              ...followingIds.map((id) => new mongoose.Types.ObjectId(id)),
              new mongoose.Types.ObjectId(currentUserId),
            ],
          },
        },
      },
      { $sort: { count: -1 } },
      { $limit: limit },
    ]);
    // when the part above runs
    // You’re doing:
    // A small “data pipeline” in MongoDB that: Looks at the people you follow, Finds who they follow, Counts how many of them follow the same person, Suggests the most “mutually connected” users first Removes anyone you already follow or yourself Then we fetch those users and if there are not enough, we fill the rest with popular users.

    const secondDegreeIds = secondDegree.map((r) => r._id);

    const candidates = await User.find({ _id: { $in: secondDegreeIds } })
      .select("username name profilePicture bio followers")
      .lean();

    if (candidates.length < limit) {
      const needed = limit - candidates.length;
      const excludeIds = [
        ...followingIds,
        String(currentUserId),
        ...secondDegreeIds.map(String),
      ];
      const popular = await User.find({
        _id: { $nin: excludeIds.map((id) => new mongoose.Types.ObjectId(id)) },
      })
        .select("username name profilePicture bio followers")
        .sort({ "followers.length": -1 })
        .limit(needed)
        .lean();

      const result = candidates.concat(popular);
      return res.json({ results: result.slice(0, limit) });
    }

    res.json({ results: candidates.slice(0, limit) });
  } catch (err) {
    console.error("suggestUsers error:", err);
    res.status(500).json({ message: "Server error generating suggestions" });
  }
};

// Notes: The aggregate step uses the following arrays of the people you follow to find mutuals.
// If followers or following arrays are large, consider storing a follower count field on the user document and updating it atomically for sorting.
