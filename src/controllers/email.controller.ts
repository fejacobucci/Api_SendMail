import { NextFunction, Request, Response } from "express";
import { sendPurchaseEmailSchema } from "../schemas/sendPurchaseEmail.schema";
import { sendPurchaseEmail, verifySmtpConnection } from "../services/mailer.service";
import { HttpError } from "../middlewares/errorHandler";
import { logger } from "../utils/logger";

export async function healthCheck(_req: Request, res: Response): Promise<void> {
  res.status(200).json({ success: true, status: "ok", timestamp: new Date().toISOString() });
}

export async function handleSendPurchaseEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
  const parseResult = sendPurchaseEmailSchema.safeParse(req.body);

  if (!parseResult.success) {
    const details = parseResult.error.issues.map((issue) => ({
      campo: issue.path.join("."),
      mensagem: issue.message,
    }));
    res.status(400).json({
      success: false,
      error: "validation_error",
      message: "Dados inválidos no corpo da requisição.",
      details,
    });
    return;
  }

  try {
    const result = await sendPurchaseEmail(parseResult.data);
    res.status(200).json({
      success: true,
      messageId: result.messageId,
      destinatario: result.destinatario,
      subject: result.subject,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Falha desconhecida ao enviar e-mail.";
    logger.error("Falha ao enviar e-mail de compra", { message, destinatario: parseResult.data.destinatario });
    next(new HttpError(502, "email_send_failed", message));
  }
}

export async function handleTestConnection(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await verifySmtpConnection();
    res.status(200).json({ success: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Falha desconhecida ao testar conexão SMTP.";
    next(new HttpError(502, "smtp_connection_failed", message));
  }
}
