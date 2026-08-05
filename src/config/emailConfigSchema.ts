import { z } from "zod";

export const smtpAuthSchema = z.object({
  user: z.string().min(1, "smtp.auth.user é obrigatório"),
  pass: z.string().min(1, "smtp.auth.pass é obrigatório"),
});

export const smtpSchema = z.object({
  host: z.string().min(1, "smtp.host é obrigatório"),
  port: z.number().int().positive(),
  secure: z.boolean(),
  auth: smtpAuthSchema,
});

export const fromSchema = z.object({
  name: z.string().min(1, "from.name é obrigatório"),
  email: z.string().email("from.email deve ser um e-mail válido"),
});

export const templateSchema = z.object({
  subject: z.string().min(1, "subject é obrigatório"),
  bodyHtml: z.string().min(1, "bodyHtml é obrigatório"),
  bodyText: z.string().optional(),
});

export const emailAppConfigSchema = z.object({
  smtp: smtpSchema,
  from: fromSchema,
  replyTo: z.string().email().nullable().optional(),
  defaultTemplate: templateSchema,
});

export type EmailAppConfigParsed = z.infer<typeof emailAppConfigSchema>;
