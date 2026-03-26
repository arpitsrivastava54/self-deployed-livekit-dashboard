import mongoose from "mongoose";

import { getMongoUri } from "@/config/env";

interface MongooseGlobal {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

const globalForMongoose = globalThis as unknown as { mongooseCache?: MongooseGlobal };

function getCache(): MongooseGlobal {
  if (!globalForMongoose.mongooseCache) {
    globalForMongoose.mongooseCache = { conn: null, promise: null };
  }
  return globalForMongoose.mongooseCache;
}

/**
 * Cached connection for Next.js App Router (avoids new connections per request in dev).
 */
export async function connectMongo(): Promise<typeof mongoose> {
  const cache = getCache();
  if (cache.conn) return cache.conn;
  if (!cache.promise) {
    const uri = getMongoUri();
    cache.promise = mongoose.connect(uri, { bufferCommands: false });
  }
  cache.conn = await cache.promise;
  return cache.conn;
}
