import { createServer, type Server } from 'http';
import { app } from './app.js';
import { connectDb, disconnectDb } from './config/db.js';
import { env } from './config/env.js';

let server: Server | undefined;
let shuttingDown = false;

async function shutdown(signal: NodeJS.Signals) {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  console.log(`${signal} received. Shutting down API...`);

  const forceExitTimer = setTimeout(() => {
    console.error('Graceful shutdown timed out. Forcing exit.');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server!.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
      console.log('HTTP server closed');
    }

    await disconnectDb();
    process.exit(0);
  } catch (error) {
    console.error('Error during graceful shutdown', error);
    process.exit(1);
  }
}

async function bootstrap() {
  await connectDb();

  server = createServer(app);
  server.listen(env.port, () => {
    console.log(`API running on http://localhost:${env.port}`);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception', error);
  void shutdown('SIGTERM');
});
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection', reason);
  void shutdown('SIGTERM');
});

bootstrap().catch(async (error) => {
  console.error('Failed to start API', error);
  await disconnectDb().catch(() => undefined);
  process.exit(1);
});
