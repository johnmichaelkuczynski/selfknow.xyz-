import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import path from "node:path";
import fs from "node:fs";
import { setupAuth } from "./auth/setup";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(cors({ credentials: true, origin: true }));

// Raw body must be parsed BEFORE express.json so the session cookie handler
// receives the raw stream; json/urlencoded parsers come after.
app.use(express.urlencoded({ extended: true }));

// Mount Google OAuth, session middleware, passport — must come before routes.
setupAuth(app);

// After passport runs, expose req.user.id as req.userId (string) so that
// existing per-user route handlers work without further changes.
app.use((req, _res, next) => {
  if (req.user) req.userId = String(req.user.id);
  next();
});

app.use(express.json());

app.use("/api", router);

// In production, serve the built speak-course frontend from the same process.
if (process.env.NODE_ENV === "production") {
  const candidates = [
    path.resolve(process.cwd(), "artifacts/speak-course/dist/public"),
    path.resolve(process.cwd(), "../speak-course/dist/public"),
    path.resolve(process.cwd(), "../../artifacts/speak-course/dist/public"),
  ];
  const staticDir = candidates.find((p) => fs.existsSync(p));

  if (staticDir) {
    const indexHtml = path.join(staticDir, "index.html");
    logger.info({ staticDir }, "Serving speak-course static bundle");
    app.use(express.static(staticDir, { index: false }));
    app.get(/^\/(?!api\/).*/, (_req, res, next) => {
      if (!fs.existsSync(indexHtml)) return next();
      res.sendFile(indexHtml);
    });
  } else {
    logger.warn(
      { tried: candidates },
      "speak-course static bundle not found; only /api will be served",
    );
  }
}

export default app;
