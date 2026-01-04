export interface CommentStyle {
 line?: string;
 block?: [string, string];
 strings?: {
  single?: boolean;
  double?: boolean;
  backtick?: boolean;
 };
 regexLiterals?: boolean;
 docs?: { line?: string; block?: [string, string] };
 debug?: string[]; // Regex strings matching the START of a debug statement (ignoring whitespace)
 regions?: { start: string; end: string }[];
}

export const defaultLanguageConfig: Record<string, CommentStyle> = {
 // C-Style
 javascript: {
  line: '//',
  block: ['/*', '*/'],
  strings: { single: true, double: true, backtick: true },
  regexLiterals: true,
  docs: { block: ['/**', '*/'] },
  debug: ['console\\.log', 'console\\.warn', 'console\\.error', 'console\\.debug', 'debugger'],
  regions: [{ start: '#region', end: '#endregion' }]
 },
 typescript: {
  line: '//',
  block: ['/*', '*/'],
  strings: { single: true, double: true, backtick: true },
  regexLiterals: true,
  docs: { block: ['/**', '*/'] },
  debug: ['console\\.log', 'console\\.warn', 'console\\.error', 'console\\.debug', 'debugger'],
  regions: [{ start: '#region', end: '#endregion' }]
 },
 c: { line: '//', block: ['/*', '*/'], strings: { double: true } },
 cpp: { line: '//', block: ['/*', '*/'], strings: { double: true } },
 java: { line: '//', block: ['/*', '*/'], strings: { single: true, double: true } },
 csharp: { line: '//', block: ['/*', '*/'], strings: { double: true } },
 go: { line: '//', block: ['/*', '*/'], strings: { double: true, backtick: true } },
 rust: { line: '//', block: ['/*', '*/'], strings: { double: true } },

 // Hash-Style
 python: {
  line: '#',
  strings: { single: true, double: true },
  docs: { block: ['"""', '"""'] },
  debug: ['print']
 }, // Python multiline strings are technically just strings, not comments
 yaml: { line: '#' },
 dockerfile: { line: '#' },
 shellscript: { line: '#', strings: { single: true, double: true } },
 ruby: { line: '#', strings: { single: true, double: true }, regexLiterals: true },
 perl: { line: '#', strings: { single: true, double: true }, regexLiterals: true },

 // Double-Dash Style
 lua: { line: '--', block: ['--[[', ']]'], strings: { single: true, double: true } },
 sql: { line: '--', block: ['/*', '*/'], strings: { single: true } }, // SQL standard uses single quotes
 haskell: { line: '--', block: ['{-', '-}'], strings: { double: true } },

 // Other
 html: { block: ['<!--', '-->'] },
 xml: { block: ['<!--', '-->'] },
 css: { block: ['/*', '*/'], strings: { single: true, double: true } },
 less: { line: '//', block: ['/*', '*/'], strings: { single: true, double: true } },
 scss: { line: '//', block: ['/*', '*/'], strings: { single: true, double: true } }
};
