/**
 * Utilidades de parsing tolerante para respostas JSON streamadas/imperfeitas.
 */

const SIMPLE_ESCAPES: Record<string, string> = {
  '"': '"',
  '\\': '\\',
  '/': '/',
  b: '\b',
  f: '\f',
  n: '\n',
  r: '\r',
  t: '\t',
};

/**
 * Extrai (desescapado) o valor parcial de "message" de um buffer JSON
 * incompleto, para exibição progressiva durante o streaming.
 * Retorna '' enquanto o campo ainda não começou a chegar.
 */
export function extractMessageFromPartialJson(buffer: string): string {
  const keyMatch = /"message"\s*:\s*"/.exec(buffer);
  if (!keyMatch) return '';
  let i = keyMatch.index + keyMatch[0].length;
  let out = '';
  while (i < buffer.length) {
    const ch = buffer[i];
    if (ch === '"') return out; // string fechou — message completo
    if (ch === '\\') {
      const esc = buffer[i + 1];
      if (esc === undefined) return out; // escape cortado no fim do buffer
      if (esc === 'u') {
        const hex = buffer.slice(i + 2, i + 6);
        if (hex.length < 4) return out; // \uXX cortado
        const code = parseInt(hex, 16);
        if (!Number.isNaN(code)) out += String.fromCharCode(code);
        i += 6;
        continue;
      }
      out += SIMPLE_ESCAPES[esc] ?? esc;
      i += 2;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

/**
 * Fallback de parse: localiza o primeiro objeto JSON balanceado no texto
 * (ignorando cercas markdown e prosa em volta) e tenta JSON.parse.
 */
export function extractFirstJsonObject(text: string): unknown | null {
  const start = text.indexOf('{');
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (ch === '\\') i += 1;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(start, i + 1));
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}
