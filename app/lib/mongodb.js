import { MongoClient } from "mongodb";

const dbName = process.env.MONGODB_DB || "your-database-name";

/**
 * Connect to MongoDB lazily using the configured MONGODB_URI.
 * @returns {Promise<{ client: MongoClient, db: import("mongodb").Db }>}
 */
export async function connectToDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not configured");
  }

  let clientPromise;
  const options = { serverSelectionTimeoutMS: 5000 };

  if (process.env.NODE_ENV === "development") {
    if (!global._mongoClientPromise) {
      const client = new MongoClient(uri, options);
      global._mongoClientPromise = client.connect();
    }
    clientPromise = global._mongoClientPromise;
  } else {
    if (!global._mongoProdClientPromise) {
      const client = new MongoClient(uri, options);
      global._mongoProdClientPromise = client.connect();
    }
    clientPromise = global._mongoProdClientPromise;
  }

  const client = await clientPromise;
  const db = client.db(dbName);
  return { client, db };
}
