const VARIABLE_PATTERN = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

/**
 * Substitui placeholders "{{variavel}}" pelo valor correspondente em `variaveis`.
 * Placeholders sem valor informado são mantidos vazios para não vazar "{{...}}" no e-mail final.
 */
export function interpolateTemplate(text: string, variaveis: Record<string, string | number> = {}): string {
  return text.replace(VARIABLE_PATTERN, (fullMatch, variableName: string) => {
    const value = variaveis[variableName];
    return value === undefined || value === null ? "" : String(value);
  });
}

export function extractTemplateVariables(text: string): string[] {
  const names = new Set<string>();
  let match: RegExpExecArray | null;
  const pattern = new RegExp(VARIABLE_PATTERN);
  while ((match = pattern.exec(text)) !== null) {
    names.add(match[1]);
  }
  return Array.from(names);
}
