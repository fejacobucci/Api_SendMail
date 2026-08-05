import { NextFunction, Request, Response } from "express";
import { logger } from "../utils/logger";

export class HttpError extends Error {
  statusCode: number;
  code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction): void {
  if (err instanceof HttpError) {
    res.status(err.statusCode).json({ success: false, error: err.code, message: err.message });
    return;
  }

  const message = err instanceof Error ? err.message : "Erro desconhecido";
  logger.error("Erro não tratado ao processar requisição", { message, path: req.path });

  res.status(500).json({
    success: false,
    error: "internal_server_error",
    message,
  });
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    error: "not_found",
    message: `Rota "${req.method} ${req.path}" não existe.`,
  });
}
