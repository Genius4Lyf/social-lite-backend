import Notification from "../models/Notification.js";

// Get all notifications for a logged-in user
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user._id;

    const notifications = await Notification.find({ recipient: userId })
      .populate("sender", "username profilePicture")
      .populate("post", "content")
      .sort({ createdAt: -1 })
      .lean();

    res.json({ results: notifications });
  } catch (err) {
    console.error("getNotifications error:", err);
    res.status(500).json({ message: "Server error fetching notifications" });
  }
};

// Mark a single notification as read
export const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipient: userId },
      { read: true },
      { new: true }
    );

    if (!notification)
      return res.status(404).json({ message: "Notification not found" });

    res.json({ message: "Notification marked as read", notification });
  } catch (err) {
    console.error("markAsRead error:", err);
    res.status(500).json({ message: "Server error marking notification" });
  }
};

// Clear all notifications
export const clearNotifications = async (req, res) => {
  try {
    const userId = req.user._id;
    await Notification.deleteMany({ recipient: userId });
    res.json({ message: "All notifications cleared" });
  } catch (err) {
    console.error("clearNotifications error:", err);
    res.status(500).json({ message: "Server error clearing notifications" });
  }
};
