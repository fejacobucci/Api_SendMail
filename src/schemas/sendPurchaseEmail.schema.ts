import { z } from "zod";

export const attachmentSchema = z.object({
  filename: z.string().min(1),
  content: z.string().min(1),
  encoding: z.enum(["base64", "utf-8", "binary", "hex"]).optional(),
  contentType: z.string().optional(),
});

export const sendPurchaseEmailSchema = z.object({
  destinatario: z.string().email("O campo 'destinatario' deve ser um e-mail válido."),
  variaveis: z.record(z.union([z.string(), z.number()])).optional(),
  template: z
    .object({
      subject: z.string().min(1).optional(),
      bodyHtml: z.string().min(1).optional(),
      bodyText: z.string().min(1).optional(),
    })
    .optional(),
  anexos: z.array(attachmentSchema).max(10, "Máximo de 10 anexos por envio.").optional(),
  replyTo: z.string().email().optional(),
});

export type SendPurchaseEmailBody = z.infer<typeof sendPurchaseEmailSchema>;
