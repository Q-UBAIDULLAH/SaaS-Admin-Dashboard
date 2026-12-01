import mongoose from "mongoose";

let connecting = null;

// Safe to call on every request: reuses the open connection, or the in-flight attempt.
export async function connectDB(uri) {
  if (mongoose.connection.readyState === 1) return;
  if (connecting && [0, 3].includes(mongoose.connection.readyState)) connecting = null; // dropped, retry

  if (!connecting) {
    mongoose.set("strictQuery", true);
    connecting = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 8000 })
      .then(() => console.log("MongoDB connected"))
      .catch((err) => {
        connecting = null;
        throw err;
      });
  }
  await connecting;
}
