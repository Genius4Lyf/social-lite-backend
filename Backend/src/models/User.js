import mongoose from "mongoose";
import bcrypt from "bcrypt";

const userSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["FO", "CC", "MDTS", "FE", "FS", "WSS", "ME", "MT"],
    },
    segment: {
      type: String,
      enum: ["wireline", "testing"],
      required: true,
    },
    fullname: { type: String, required: true },
    username: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    // Extend the User model to include social profile fields, create endpoints for: Getting user profile data Updating user information (bio, avatar, etc.) Supporting frontend Web & Mobile profile management
    bio: {
      type: String,
      maxlength: 250,
      trim: true,
    },
    avatar: {
      type: String,
      default: "",
    },
    location: {
      type: String,
      trim: true,
    },
    website: {
      type: String,
      trim: true,
    },
    followers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    following: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    // This allows each user to have a profile identity, and relationships with other users for the social layer later.
    verified: { type: Boolean, default: false },
    verificationToken: String,
    resetPasswordToken: String,
    resetPasswordExpires: Date,
  },
  { timestamps: true }
);

// near top of file, after schema definition and before export
userSchema.index({ username: 1 });
userSchema.index({ name: "text", username: "text", bio: "text" }); // text index for fuzzy-ish searches

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Compare plain password with hashed one
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model("User", userSchema);
