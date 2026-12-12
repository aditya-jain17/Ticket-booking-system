import mongoose from "mongoose";

const TEST_DB_NAME = "Ticket_booking_system_test";

export const connectTestDb = async (): Promise<void> => {
  const uri = process.env.MONGO_URI_TEST;

  if (!uri) {
    throw new Error("MONGO_URI_TEST is not configured");
  }

  await mongoose.connect(uri, {
    dbName: TEST_DB_NAME,
  });
  await clearTestDb();
};

export const clearTestDb = async (): Promise<void> => {
  if (mongoose.connection.name !== TEST_DB_NAME) {
    throw new Error("Unsafe database cleanup prevented");
  }

  const collections = await mongoose.connection.db!.collections();

  await Promise.all(
    collections.map((collection) => collection.deleteMany({}))
  );
};

export const closeTestDb = async (): Promise<void> => {
  await mongoose.disconnect();
};