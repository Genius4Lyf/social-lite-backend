import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: { type: String, enum: ["follow", "like", "comment"], required: true },
    entityId: { type: mongoose.Schema.Types.ObjectId, refPath: "entityType" }, // optional, for posts/comments later
    entityType: { type: String, enum: ["Post", "Comment"], required: false },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("Notification", notificationSchema);
