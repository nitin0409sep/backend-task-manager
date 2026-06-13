import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDb() {
  await mongoose.connect(env.mongoUri);
  console.log('MongoDB connected');
}

export async function disconnectDb() {
  await mongoose.disconnect();
  console.log('MongoDB disconnected');
}
