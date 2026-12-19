require("dotenv").config();

const REQUIRED_ENV_VARS = [
  "MONGO_URI",
  "JWT_SECRET",
  "GOOGLE_CLIENT_ID",
  "IMAGEKIT_PRIVATE_KEY",
];

const missingEnv = REQUIRED_ENV_VARS.filter(
  (key) => !process.env[key] || String(process.env[key]).trim() === ""
);

if (missingEnv.length > 0) {
  console.error(
    `Fatal startup error: Missing required environment variable(s): ${missingEnv.join(", ")}`
  );
  process.exit(1);
}

const app = require("./src/app");
const connectDB = require("./src/db/db");
const { startCuratedScheduler, stopCuratedScheduler } = require("./src/schedulers/catalogSync.scheduler");

let server;
async function start() {
  await connectDB();
  const port = process.env.PORT || 3000;
  server = app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
    startCuratedScheduler();
  });
}

start().catch((error) => {
  console.error("Backend startup failed:", error.name, error.code || "");
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Promise Rejection:", reason);
});

process.on("SIGTERM", () => {
  stopCuratedScheduler();
  if (!server) return process.exit(0);
  server.close(() => {
    process.exit(0);
  });
});
