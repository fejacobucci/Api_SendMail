import cors from "cors";
import express, { Express } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import emailRoutes from "./routes/email.routes";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "5mb" }));

  const limiter = rateLimit({
    windowMs: 60 * 1000,
    max: Number(process.env.RATE_LIMIT_MAX_PER_MINUTE || 60),
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use(limiter);

  app.use("/api/v1", emailRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
