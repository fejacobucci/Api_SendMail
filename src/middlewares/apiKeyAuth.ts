import crypto from "crypto";
import { NextFunction, Request, Response } from "express";

const API_KEY_HEADER = "x-api-key";

function safeCompare(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) return false;
  return crypto.timingSafeEqual(bufferA, bufferB);
}

export function apiKeyAuth(req: Request, res: Response, next: NextFunction): void {
  const expectedApiKey = process.env.API_KEY;

  if (!expectedApiKey) {
    res.status(500).json({
      success: false,
      error: "server_misconfigured",
      message: "A variável de ambiente API_KEY não está configurada no servidor.",
    });
    return;
  }

  const providedApiKey = req.header(API_KEY_HEADER);

  if (!providedApiKey || !safeCompare(providedApiKey, expectedApiKey)) {
    res.status(401).json({
      success: false,
      error: "unauthorized",
      message: `Chave de API ausente ou inválida. Envie o header "${API_KEY_HEADER}".`,
    });
    return;
  }

  next();
}
