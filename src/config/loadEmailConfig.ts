import fs from "fs";
import path from "path";
import { emailAppConfigSchema } from "./emailConfigSchema";
import { EmailAppConfig } from "../types/email.types";

const ENV_PLACEHOLDER = /^\$\{([A-Z0-9_]+)\}$/;

/**
 * Resolve valores no formato "${NOME_DA_VARIAVEL}" usando process.env,
 * permitindo manter segredos (senha SMTP, etc.) fora do JSON versionado.
 */
function resolveEnvPlaceholders<T>(value: T): T {
  if (typeof value === "string") {
    const match = value.match(ENV_PLACEHOLDER);
    if (match) {
      const envVarName = match[1];
      const resolved = process.env[envVarName];
      if (resolved === undefined) {
        throw new Error(
          `A variável de ambiente "${envVarName}" referenciada no JSON de configuração não foi definida.`
        );
      }
      return resolved as unknown as T;
    }
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => resolveEnvPlaceholders(item)) as unknown as T;
  }

  if (value !== null && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      result[key] = resolveEnvPlaceholders(val);
    }
    return result as unknown as T;
  }

  return value;
}

export function getEmailConfigPath(): string {
  const configuredPath = process.env.EMAIL_CONFIG_PATH || "config/email.config.json";
  return path.isAbsolute(configuredPath) ? configuredPath : path.join(process.cwd(), configuredPath);
}

export function loadEmailConfig(): EmailAppConfig {
  const configPath = getEmailConfigPath();

  if (!fs.existsSync(configPath)) {
    throw new Error(
      `Arquivo de configuração de e-mail não encontrado em "${configPath}". ` +
        `Copie config/email.config.example.json para config/email.config.json e preencha os dados.`
    );
  }

  const raw = fs.readFileSync(configPath, "utf-8");

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(raw);
  } catch (err) {
    throw new Error(`O arquivo de configuração "${configPath}" não é um JSON válido: ${(err as Error).message}`);
  }

  const resolved = resolveEnvPlaceholders(parsedJson);

  const validation = emailAppConfigSchema.safeParse(resolved);
  if (!validation.success) {
    const issues = validation.error.issues.map((i) => `- ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Configuração de e-mail inválida em "${configPath}":\n${issues}`);
  }

  return validation.data;
}
