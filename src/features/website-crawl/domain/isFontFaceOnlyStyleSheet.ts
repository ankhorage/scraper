const quoted = String.raw`"(?:[^"\\\n]|\\[\s\S])*"|'(?:[^'\\\n]|\\[\s\S])*'`;
const tokens = new RegExp(
  [
    String.raw`(?<comment>\/\*[\s\S]*?\*\/)`,
    `(?<string>${quoted})`,
    // Parentheses are only accepted in these functions so that a stray quote can never hide a rule.
    String.raw`(?<call>(?:url|format|local|tech)\(\s*(?:${quoted}|[^\s"'()\\]*)\s*\))`,
    String.raw`(?<open>@font-face\s*\{)`,
    String.raw`(?<charset>@charset\s+"[^"\\\n]*"\s*;)`,
    String.raw`(?<close>\})`,
    String.raw`(?<space>\s+)`,
    String.raw`(?<other>[\s\S])`,
  ].join('|'),
  'giu',
);
const forbiddenInside = new Set(['{', '(', '"', "'", '\\']);

/** Advance the nesting depth by one token, or return -1 once the sheet holds anything but font faces. */
const advance = (depth: number, token: RegExpExecArray): number => {
  if (depth < 0) return depth;
  const { comment, string, call, open, charset, close, space, other } = token.groups ?? {};
  if (comment !== undefined || space !== undefined) return depth;
  if (depth === 0) return open !== undefined ? 1 : charset !== undefined ? 0 : -1;
  if (close !== undefined) return 0;
  if (string !== undefined || call !== undefined) return depth;
  if (other === undefined || forbiddenInside.has(other)) return -1;
  // A lone slash followed by a star is an unterminated comment, which the browser reads differently.
  return other === '/' && token.input[token.index + 1] === '*' ? -1 : depth;
};

/*** Decide from stylesheet source text that it consists only of `@font-face` blocks, which declare font resources and can never style an element. Any other construct, such as a style rule, `@import`, an unterminated token, or an escape, makes the answer false. */
export const isFontFaceOnlyStyleSheet = (text: string): boolean =>
  [...text.replace(/^\uFEFF/u, '').matchAll(tokens)].reduce(advance, 0) === 0;
