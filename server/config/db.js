const mongoose = require('mongoose');

let memoryServer = null;

const connectDB = async () => {
  const rawURI = process.env.MONGO_URI || '';
  const isPlaceholder =
    !rawURI ||
    rawURI.includes('<YOUR_PASSWORD>') ||
    rawURI.includes('<YOUR_CLUSTER>') ||
    rawURI === 'your_mongodb_atlas_connection_string';

  const mongoURI = isPlaceholder ? 'mongodb://127.0.0.1:27017/playlance' : rawURI;

  if (isPlaceholder) {
    console.warn('⚠️ MONGO_URI still has placeholder credentials. Trying local MongoDB (127.0.0.1:27017)...');
  }

  try {
    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`✅ MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      try {
        console.warn('⚠️ Local MongoDB not reachable. Starting in-memory MongoDB for local development...');
        const { MongoMemoryServer } = require('mongodb-memory-server');
        memoryServer = await MongoMemoryServer.create();
        const memUri = memoryServer.getUri();
        const conn = await mongoose.connect(memUri);
        console.log(`✅ In-Memory MongoDB connected: ${memUri}`);
        return conn;
      } catch (memErr) {
        console.error('❌ Failed to start in-memory MongoDB:', memErr.message);
      }
    }
    console.error('❌ MongoDB connection error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
