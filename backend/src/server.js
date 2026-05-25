import { app } from "./app.js";
import { connectDb } from "./config/db.js";
import { env } from "./config/env.js";

async function bootstrap() {
  if (env.mongoUri) {
    try {
      await connectDb();
    } catch (error) {
      console.warn("MongoDB connection failed. The API will start, but saving expenses requires MongoDB.");
      console.warn(error.message);
    }
  }

  app.listen(env.port, () => {
    console.log(`API server running on http://localhost:${env.port}`);
  });
}

bootstrap();
