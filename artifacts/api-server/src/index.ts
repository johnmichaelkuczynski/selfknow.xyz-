import app from "./app";
import { logger } from "./lib/logger";
import { seedSpeakingIfEmpty } from "./lib/seedSpeaking";
import { ensureSessionTable } from "./auth/setup";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function start() {
  await ensureSessionTable();
  logger.info("Session table ready");

  seedSpeakingIfEmpty().catch((err) => {
    logger.error({ err }, "Speaking seed failed");
  });

  app.listen(port, (err) => {
    if (err) {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    }
    logger.info({ port }, "Server listening");
  });
}

start().catch((err) => {
  logger.error({ err }, "Server startup failed");
  process.exit(1);
});
