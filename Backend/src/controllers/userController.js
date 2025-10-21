import User from "../models/User.js";
import { createNotification } from "../utils/createNotification.js";

// @desc   Follow a user
// @route  PUT /api/users/:id/follow
// @access Private
export const followUser = async (req, res) => {
  try {
    const userId = req.user._id; // current logged-in user
    const targetId = req.params.id; // user to follow

    if (String(userId) === String(targetId)) {
      return res.status(400).json({ message: "You cannot follow yourself" });
    }

    const targetUser = await User.findById(targetId);
    const currentUser = await User.findById(userId);

    if (!targetUser) return res.status(404).json({ message: "User not found" });

    // Already following?
    if (targetUser.followers.includes(userId)) {
      return res.status(400).json({ message: "Already following this user" });
    }

    targetUser.followers.push(userId);
    currentUser.following.push(targetId);

    await targetUser.save();
    await currentUser.save();

    // 🔔 create notification
    await createNotification({
      recipient: targetId,
      sender: userId,
      type: "follow",
      message: `${currentUser.username} started following you.`,
    });

    res.json({ message: "Followed successfully" });
  } catch (err) {
    console.error("followUser error:", err);
    res.status(500).json({ message: "Server error following user" });
  }
};

// @desc   Unfollow a user
// @route  PUT /api/users/:id/unfollow
// @access Private
export const unfollowUser = async (req, res) => {
  if (req.user._id.toString() === req.params.id) {
    return res.status(400).json({ message: "You cannot unfollow yourself" });
  }

  const userToUnfollow = await User.findById(req.params.id);
  const currentUser = await User.findById(req.user._id);

  if (!userToUnfollow) {
    return res.status(404).json({ message: "User not found" });
  }

  if (!userToUnfollow.followers.includes(req.user._id)) {
    return res.status(400).json({ message: "You are not following this user" });
  }

  userToUnfollow.followers = userToUnfollow.followers.filter(
    (id) => id.toString() !== req.user._id.toString()
  );

  currentUser.following = currentUser.following.filter(
    (id) => id.toString() !== userToUnfollow._id.toString()
  );

  await userToUnfollow.save();
  await currentUser.save();

  res.status(200).json({ message: "User unfollowed successfully" });
};

// @desc   Get user's followers list
// @route  GET /api/users/:id/followers
// @access Private
export const getFollowers = async (req, res) => {
  const user = await User.findById(req.params.id).populate(
    "followers",
    "name username profilePicture"
  );

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  res.json(user.followers);
};

// @desc   Get user's following list
// @route  GET /api/users/:id/following
// @access Private
export const getFollowing = async (req, res) => {
  const user = await User.findById(req.params.id).populate(
    "following",
    "name username profilePicture"
  );

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  res.json(user.following);
};
