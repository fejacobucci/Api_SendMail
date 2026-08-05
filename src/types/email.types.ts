export interface SmtpAuthConfig {
  user: string;
  pass: string;
}

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: SmtpAuthConfig;
}

export interface FromConfig {
  name: string;
  email: string;
}

export interface TemplateConfig {
  subject: string;
  bodyHtml: string;
  bodyText?: string;
}

export interface EmailAppConfig {
  smtp: SmtpConfig;
  from: FromConfig;
  replyTo?: string | null;
  defaultTemplate: TemplateConfig;
}

export interface AttachmentInput {
  filename: string;
  content: string;
  encoding?: "base64" | "utf-8" | "binary" | "hex";
  contentType?: string;
}

export interface SendPurchaseEmailRequest {
  destinatario: string;
  variaveis?: Record<string, string | number>;
  template?: Partial<TemplateConfig>;
  anexos?: AttachmentInput[];
  replyTo?: string;
}
