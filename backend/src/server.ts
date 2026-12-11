import "dotenv/config";
import app from "./app";
import { connectDatabase } from "./config/database";
import { loadEnv } from "./config/env";

const startServer = async (): Promise<void> => {
  try {
    const env = loadEnv();

    await connectDatabase(env.mongoUri);

    app.listen(env.port, () => {
      console.log(`TicketNest server running on port ${env.port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();