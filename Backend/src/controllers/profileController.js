import User from "../models/User.js";

// @desc Get logged-in user's profile
// @route GET /api/profile/me
// @access Private
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.status(200).json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// @desc Update logged-in user's profile
// @route PUT /api/profile/me
// @access Private
export const updateProfile = async (req, res) => {
  try {
    const { name, bio, location, website, avatar } = req.body;

    const updates = {
      ...(name && { name }),
      ...(bio && { bio }),
      ...(location && { location }),
      ...(website && { website }),
      ...(avatar && { avatar }),
    };

    const user = await User.findByIdAndUpdate(req.user.id, updates, {
      new: true,
    }).select("-password");

    res.status(200).json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};
