// Lightweight HTML / CSS / JS tokenizer that outputs safe React-rendered span tokens
export interface HighlightToken {
  type: 'plain' | 'tag' | 'attr' | 'string' | 'comment' | 'keyword' | 'number' | 'punct';
  text: string;
}

const TOKEN_COLORS: Record<HighlightToken['type'], string> = {
  plain: '#cbd5e1',
  tag: '#22d3ee',
  attr: '#a78bfa',
  string: '#fbbf24',
  comment: '#64748b',
  keyword: '#f472b6',
  number: '#38bdf8',
  punct: '#94a3b8',
};

export function getTokenColor(type: HighlightToken['type']): string {
  return TOKEN_COLORS[type];
}

const JS_KEYWORDS = new Set([
  'const',
  'let',
  'var',
  'function',
  'return',
  'if',
  'else',
  'for',
  'while',
  'switch',
  'case',
  'break',
  'continue',
  'new',
  'class',
  'extends',
  'true',
  'false',
  'null',
  'undefined',
  'this',
  'typeof',
  'try',
  'catch',
  'async',
  'await',
  'document',
  'window',
  'Math',
  'requestAnimationFrame',
]);

export function tokenizeCodeLine(line: string): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  let i = 0;
  const len = line.length;

  while (i < len) {
    // HTML comment
    if (line.startsWith('<!--', i)) {
      const end = line.indexOf('-->', i + 4);
      const stop = end === -1 ? len : end + 3;
      tokens.push({ type: 'comment', text: line.slice(i, stop) });
      i = stop;
      continue;
    }
    // Single-line JS comment
    if (line.startsWith('//', i)) {
      tokens.push({ type: 'comment', text: line.slice(i) });
      break;
    }
    // Strings ("...", '...', `...`)
    const ch = line[i];
    if (ch === '"' || ch === "'" || ch === '`') {
      let j = i + 1;
      while (j < len) {
        if (line[j] === '\\') {
          j += 2;
          continue;
        }
        if (line[j] === ch) {
          j += 1;
          break;
        }
        j += 1;
      }
      tokens.push({ type: 'string', text: line.slice(i, j) });
      i = j;
      continue;
    }
    // HTML tag opening / closing
    if (ch === '<' && (line[i + 1] === '/' || line[i + 1] === '!' || /[a-zA-Z]/.test(line[i + 1] || ''))) {
      let j = i + 1;
      let prefix = '<';
      if (line[j] === '/' || line[j] === '!') {
        prefix += line[j];
        j += 1;
      }
      tokens.push({ type: 'punct', text: prefix });
      let k = j;
      while (k < len && /[a-zA-Z0-9-]/.test(line[k])) k += 1;
      if (k > j) {
        tokens.push({ type: 'tag', text: line.slice(j, k) });
      }
      i = k;
      continue;
    }
    if (ch === '>') {
      tokens.push({ type: 'punct', text: '>' });
      i += 1;
      continue;
    }
    // Attribute followed by =
    if (/[a-zA-Z_-]/.test(ch)) {
      let k = i;
      while (k < len && /[a-zA-Z0-9_$-]/.test(line[k])) k += 1;
      const word = line.slice(i, k);
      if (line[k] === '=') {
        tokens.push({ type: 'attr', text: word });
      } else if (JS_KEYWORDS.has(word)) {
        tokens.push({ type: 'keyword', text: word });
      } else {
        tokens.push({ type: 'plain', text: word });
      }
      i = k;
      continue;
    }
    // Numbers
    if (/[0-9]/.test(ch)) {
      let k = i;
      while (k < len && /[0-9.]/.test(line[k])) k += 1;
      tokens.push({ type: 'number', text: line.slice(i, k) });
      i = k;
      continue;
    }
    // Punctuation
    if (/[{}()[\];,:=+\-*/&|!]/.test(ch)) {
      tokens.push({ type: 'punct', text: ch });
      i += 1;
      continue;
    }
    // Plain character chunk
    let k = i + 1;
    while (
      k < len &&
      !/[<>"'`//a-zA-Z0-9_{}()[\];,:=+\-*/&|!]/.test(line[k])
    ) {
      k += 1;
    }
    tokens.push({ type: 'plain', text: line.slice(i, k) });
    i = k;
  }

  return tokens;
}
