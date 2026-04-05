// ============================================
// db.config.js - MongoDB Connection
// ============================================

import mongoose from 'mongoose'; // Mongoose ODM (MongoDB: Database Connection)

export const isDatabaseConnected = () => mongoose.connection.readyState === 1;

// Using async/await pattern (JS Essentials: Async/Await)
const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI;

    if (!mongoURI || mongoURI.includes('<user>') || mongoURI.includes('cluster.mongodb.net')) {
      console.warn('MongoDB URI is missing or placeholder. Starting server in in-memory dev mode.');
      return false;
    }

    const conn = await mongoose.connect(mongoURI); // Mongoose connection (MongoDB: Database Connection)
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.warn(`MongoDB Connection Error: ${error.message}`);
    console.warn('Continuing in in-memory dev mode.');
    return false;
  }
};

export default connectDB;
