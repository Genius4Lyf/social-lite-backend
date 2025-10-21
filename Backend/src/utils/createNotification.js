import Notification from "../models/Notification.js";

export const createNotification = async ({
  recipient,
  sender,
  type,
  message,
  entityId,
  entityType,
}) => {
  try {
    // Avoid self-notifications (user following themselves, etc.)
    if (String(recipient) === String(sender)) return;

    const notification = new Notification({
      recipient,
      sender,
      type,
      message,
      entityId,
      entityType,
    });

    await notification.save();
  } catch (err) {
    console.error("Error creating notification:", err);
  }
};
