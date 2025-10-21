import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from "../config/cloudinary.js";

const storage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => ({
    folder: "social-lite/profiles",
    allowed_formats: ["jpg", "png", "jpeg", "webp"],
    public_id: `${req.user._id}-${Date.now()}`,
  }),
});

const upload = multer({ storage });
export default upload;
