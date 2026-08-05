import nodemailer, { Transporter } from "nodemailer";
import { loadEmailConfig } from "../config/loadEmailConfig";
import { interpolateTemplate } from "./template.service";
import { AttachmentInput, EmailAppConfig, SendPurchaseEmailRequest, TemplateConfig } from "../types/email.types";
import { logger } from "../utils/logger";

function buildTransporter(config: EmailAppConfig): Transporter {
  return nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: {
      user: config.smtp.auth.user,
      pass: config.smtp.auth.pass,
    },
  });
}

function resolveTemplate(config: EmailAppConfig, override?: Partial<TemplateConfig>): TemplateConfig {
  return {
    subject: override?.subject ?? config.defaultTemplate.subject,
    bodyHtml: override?.bodyHtml ?? config.defaultTemplate.bodyHtml,
    bodyText: override?.bodyText ?? config.defaultTemplate.bodyText,
  };
}

function mapAttachments(anexos?: AttachmentInput[]) {
  if (!anexos || anexos.length === 0) return undefined;
  return anexos.map((anexo) => ({
    filename: anexo.filename,
    content: Buffer.from(anexo.content, anexo.encoding === "utf-8" ? "utf-8" : (anexo.encoding as BufferEncoding) || "base64"),
    contentType: anexo.contentType,
  }));
}

export interface SendResult {
  messageId: string;
  destinatario: string;
  subject: string;
}

export async function sendPurchaseEmail(request: SendPurchaseEmailRequest): Promise<SendResult> {
  const config = loadEmailConfig();
  const transporter = buildTransporter(config);

  const template = resolveTemplate(config, request.template);
  const variaveis = request.variaveis ?? {};

  const subject = interpolateTemplate(template.subject, variaveis);
  const html = interpolateTemplate(template.bodyHtml, variaveis);
  const text = template.bodyText ? interpolateTemplate(template.bodyText, variaveis) : undefined;

  const info = await transporter.sendMail({
    from: `"${config.from.name}" <${config.from.email}>`,
    to: request.destinatario,
    replyTo: request.replyTo || config.replyTo || undefined,
    subject,
    html,
    text,
    attachments: mapAttachments(request.anexos),
  });

  logger.info("E-mail enviado com sucesso", {
    destinatario: request.destinatario,
    subject,
    messageId: info.messageId,
  });

  return {
    messageId: info.messageId,
    destinatario: request.destinatario,
    subject,
  };
}

export async function verifySmtpConnection(): Promise<{ ok: true; host: string; port: number }> {
  const config = loadEmailConfig();
  const transporter = buildTransporter(config);
  await transporter.verify();
  return { ok: true, host: config.smtp.host, port: config.smtp.port };
}
