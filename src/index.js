import 'dotenv/config';
import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import mongoose from 'mongoose';

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌ Missing MONGODB_URI in environment. Set it in your .env file.');
  process.exit(1);
}

const app = new Hono();

// Track connection state so routes can report it
let dbStatus = 'connecting';

app.get('/', (c) => {
  return c.json({
    message: 'Hello World!',
    database: dbStatus,
  });
});

app.get('/health', (c) => {
  // mongoose.connection.readyState: 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  const readyState = mongoose.connection.readyState;
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];

  return c.json(
    {
      status: readyState === 1 ? 'ok' : 'unavailable',
      database: states[readyState] ?? 'unknown',
    },
    readyState === 1 ? 200 : 503
  );
});

async function start() {
  try {
    await mongoose.connect(MONGODB_URI, {
      // DigitalOcean managed MongoDB requires TLS; this is picked up
      // automatically from the connection string (?tls=true), but we
      // keep serverSelectionTimeoutMS short so failures surface fast.
      serverSelectionTimeoutMS: 10000,
    });

    dbStatus = 'connected';
    console.log('✅ Successfully connected to MongoDB (DigitalOcean managed database)');

    mongoose.connection.on('disconnected', () => {
      dbStatus = 'disconnected';
      console.warn('⚠️  MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      dbStatus = 'connected';
      console.log('✅ MongoDB reconnected');
    });

    serve({ fetch: app.fetch, port: PORT }, (info) => {
      console.log(`🚀 Server running at http://localhost:${info.port}`);
    });
  } catch (err) {
    console.error('❌ Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

start();
