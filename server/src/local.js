import "dotenv/config";
import app from "./expressApp.js";
import { connectDB } from "./config/db.js";

const { PORT = 4000, MONGODB_URI, JWT_SECRET } = process.env;
if (!MONGODB_URI || !JWT_SECRET) {
  console.error("Missing MONGODB_URI or JWT_SECRET in .env");
  process.exit(1);
}

await connectDB(MONGODB_URI);
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
