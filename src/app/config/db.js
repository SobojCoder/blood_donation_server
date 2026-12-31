
import mongoose from "mongoose";

const DB_NAME = process.env.MONGODB_DB_NAME || "Blood_Donation";

// Reuse the connection across requests (and across warm serverless invocations).
const globalForMongoose = globalThis;
if (!globalForMongoose.__mongooseCache) {
  globalForMongoose.__mongooseCache = { promise: null };
}

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing");
  }

  const cache = globalForMongoose.__mongooseCache;

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(process.env.DATABASE_URL, {
        dbName: DB_NAME,
        serverSelectionTimeoutMS: 10000,
        bufferCommands: false,
      })
      .then((instance) => {
        console.log("MongoDB Connected Successfully");
        return instance;
      })
      .catch((error) => {
        cache.promise = null;
        console.error("MongoDB Connection Error:", error.message);
        throw error;
      });
  }

  return await cache.promise;
};

export default connectDB;
