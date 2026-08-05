import fs from "fs";
import path from "path";

const LOG_DIR = path.join(process.cwd(), "logs");
const LOG_FILE = path.join(LOG_DIR, "emails.log");

function ensureLogDir(): void {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
}

interface LogEntry {
  level: "info" | "warn" | "error";
  message: string;
  [key: string]: unknown;
}

function writeLine(entry: LogEntry): void {
  const line = JSON.stringify({ timestamp: new Date().toISOString(), ...entry });

  const consoleMethod = entry.level === "error" ? console.error : entry.level === "warn" ? console.warn : console.log;
  consoleMethod(line);

  try {
    ensureLogDir();
    fs.appendFileSync(LOG_FILE, line + "\n", "utf-8");
  } catch (err) {
    console.error(`Falha ao gravar log em arquivo: ${(err as Error).message}`);
  }
}

export const logger = {
  info: (message: string, meta: Record<string, unknown> = {}) => writeLine({ level: "info", message, ...meta }),
  warn: (message: string, meta: Record<string, unknown> = {}) => writeLine({ level: "warn", message, ...meta }),
  error: (message: string, meta: Record<string, unknown> = {}) => writeLine({ level: "error", message, ...meta }),
};
