import mongoose from 'mongoose';
import { connectDb } from '../config/db.js';
import { Task } from '../models/Task.js';
import { User } from '../models/User.js';

async function syncDb() {
  await connectDb();

  await User.createCollection();
  await Task.createCollection();

  const userIndexes = await User.syncIndexes();
  const taskIndexes = await Task.syncIndexes();

  console.log('Collections synced: users, tasks');
  console.log('User indexes:', userIndexes);
  console.log('Task indexes:', taskIndexes);
}

syncDb()
  .catch((error) => {
    console.error('Failed to sync database models', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
