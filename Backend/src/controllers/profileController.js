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
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const updates = {
      name: req.body.name,
      username: req.body.username,
      bio: req.body.bio,
      location: req.body.location,
    };

    // Helper function to extract public_id from Cloudinary URL
    const extractPublicId = (url) => {
      if (!url) return null;
      const parts = url.split("/");
      const filename = parts[parts.length - 1];
      return filename.split(".")[0]; // remove extension
    };

    // Handle profile photo update
    if (req.files?.profilePhoto?.[0]?.path) {
      if (user.profilePhoto) {
        const oldPublicId = extractPublicId(user.profilePhoto);
        if (oldPublicId)
          await cloudinary.uploader.destroy(
            `social-lite/profiles/${oldPublicId}`
          );
      }
      updates.profilePhoto = req.files.profilePhoto[0].path;
    }

    // Handle cover photo update
    if (req.files?.coverPhoto?.[0]?.path) {
      if (user.coverPhoto) {
        const oldPublicId = extractPublicId(user.coverPhoto);
        if (oldPublicId)
          await cloudinary.uploader.destroy(
            `social-lite/profiles/${oldPublicId}`
          );
      }
      updates.coverPhoto = req.files.coverPhoto[0].path;
    }

    const updatedUser = await User.findByIdAndUpdate(
      user._id,
      { $set: updates },
      { new: true }
    ).select("-password");

    res.json(updatedUser);
  } catch (err) {
    console.error("updateProfile error:", err);
    res.status(500).json({ message: "Server error updating profile" });
  }
};
