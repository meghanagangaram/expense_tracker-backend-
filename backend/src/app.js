import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";
import { env } from "./config/env.js";
import { isDbConnected } from "./config/db.js";
import { expenseRouter } from "./routes/expenseRoutes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

export const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("This origin is not allowed by CORS."));
    },
    credentials: true
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(morgan(env.nodeEnv === "production" ? "combined" : "dev"));

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "ok",
    database: isDbConnected() ? "connected" : "disconnected",
    aiProvider: "groq",
    groqConfigured: Boolean(env.groqApiKey)
  });
});

app.use("/api/expenses", expenseRouter);

if (env.nodeEnv === "production") {
  const clientDistPath = path.resolve(__dirname, "../../frontend/dist");
  app.use(express.static(clientDistPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(clientDistPath, "index.html"));
  });
}

app.use(notFound);
app.use(errorHandler);
