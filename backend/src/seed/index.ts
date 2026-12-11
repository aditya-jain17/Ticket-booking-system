import "dotenv/config";
import { connectDatabase, disconnectDatabase } from "../config/database";
import { UserRepository } from "../repositories/UserRepository";
import { seedAdmin } from "./seedAdmin";
import { EventRepository } from "../repositories/EventRepository";
import { seedEvents } from "./seedEvents";

const run = async (): Promise<void> => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) throw new Error("MONGO_URI is not configured");

  await connectDatabase(mongoUri);
  try {
    const result = await seedAdmin(new UserRepository(), {
      email: process.env.ADMIN_EMAIL ?? "",
      password: process.env.ADMIN_PASSWORD ?? "",
    });
    const events = await seedEvents(new EventRepository());
    console.log(`Events: ${events.created} created, ${events.skipped} skipped`);
    console.log(result.created ? "Admin user created" : "Admin user already exists");
  } finally {
    await disconnectDatabase();
  }
};

run().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});