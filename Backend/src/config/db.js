import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config({ path: "./config.env" });
const DB = process.env.DATABASE.replace(
  "<PASSWORD>",
  process.env.DATABASE_PASSWORD
);

const connectDB = async () => {
  try {
    await mongoose.connect(DB).then((con) => {
      console.log("the connection is successfully made");
    });
  } catch (err) {
    console.log(err);
    process.exit(1);
  }
};

export default connectDB;
