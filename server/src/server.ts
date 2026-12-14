import { app } from './app.js';
import { env } from './config/env.js';
import { db } from './config/database.js';
const server = app.listen(env.PORT, '0.0.0.0', () => {
  console.log(
    JSON.stringify({ level: 'info', message: 'Aeternus Energy server listening', port: env.PORT }),
  );
});
let shuttingDown = false;
async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  const timeout = setTimeout(() => process.exit(1), 10000).unref();
  server.close(async () => {
    await db.$disconnect();
    clearTimeout(timeout);
    process.exit(0);
  });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
