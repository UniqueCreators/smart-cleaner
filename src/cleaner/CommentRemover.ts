import { CommentStyle } from './LanguageConfig';
import { ScannerState } from './core/ScannerState';
import { FeatureScanner } from './features/FeatureScanner';

export interface CancellationToken {
 isCancellationRequested: boolean;
}

export interface CleanerOptions {
 keepDocumentation: boolean;
 removeDebugStatements: boolean;
 maxConsecutiveEmptyLines: number;
 removeRegions: boolean;
 yieldThreshold: number;
}

export class CommentRemover {
 private config: Record<string, CommentStyle>;
 private options: CleanerOptions;

 constructor(
  config: Record<string, CommentStyle>,
  options: CleanerOptions
 ) {
  this.config = config;
  this.options = options;
 }

 public async removeComments(
  text: string,
  languageId: string,
  token?: CancellationToken
 ): Promise<string> {
  const style = this.config[languageId];
  if (!style) {
   console.warn(`Smart Cleaner: No config for ${ languageId }`);
   return text;
  }

  // Config Extraction
  const lineComment = style.line;
  const blockStart = style.block ? style.block[0] : null;
  const blockEnd = style.block ? style.block[1] : null;
  const strings = style.strings || {};
  const supportsRegex = !!style.regexLiterals;

  const docBlockStart = (this.options.keepDocumentation && style.docs?.block) ? style.docs.block[0] : null;
  const docBlockEnd = (this.options.keepDocumentation && style.docs?.block) ? style.docs.block[1] : null;

  // Initialize Feature Scanner
  const debugPatterns = (this.options.removeDebugStatements && style.debug)
   ? style.debug.map(s => new RegExp(`^\\s*${ s }`))
   : [];
  const regionStart = (this.options.removeRegions && style.regions) ? style.regions.map(r => r.start) : [];
  const regionEnd = (this.options.removeRegions && style.regions) ? style.regions.map(r => r.end) : [];

  const featureScanner = new FeatureScanner(debugPatterns, regionStart, regionEnd);
  const state = new ScannerState();

  let output = '';
  const len = text.length;
  let i = 0;

  const YIELD_THRESHOLD = this.options.yieldThreshold > 0 ? this.options.yieldThreshold : 5000;

  while (i < len) {
   if (token && token.isCancellationRequested) {
    throw new Error('Cancelled');
   }

   state.iterations++;
   if (state.iterations > YIELD_THRESHOLD) {
    state.iterations = 0;
    await new Promise(resolve => setTimeout(resolve, 0));
   }

   // --- Feature Check (Regions / Debug) ---
   const featureResult = featureScanner.checkLineFeatures(text, i, len, state);
   if (featureResult.shouldSkipLine) {
    i = featureResult.nextIndex;
    continue;
   }

   const char = text[i];
   const nextChar = i + 1 < len ? text[i + 1] : '';

   // --- Strings & Escapes ---
   if (!state.inCommentOrString) {
    if (char === '\\' && i + 1 < len) {
     output += char + nextChar; i += 2;
     state.lastSigChar = 'a'; state.isLineStart = false; continue;
    }
    if (strings.double && char === '"') { state.inDoubleQuote = true; output += char; i++; state.lastSigChar = '"'; state.isLineStart = false; continue; }
    if (strings.single && char === "'") { state.inSingleQuote = true; output += char; i++; state.lastSigChar = "'"; state.isLineStart = false; continue; }
    if (strings.backtick && char === '`') { state.inBackTick = true; output += char; i++; state.lastSigChar = '`'; state.isLineStart = false; continue; }
   } else if (state.inString) {
    if (char === '\\' && i + 1 < len) { output += char + nextChar; i += 2; continue; }
    if (state.inDoubleQuote && char === '"') { state.inDoubleQuote = false; state.lastSigChar = '"'; }
    else if (state.inSingleQuote && char === "'") { state.inSingleQuote = false; state.lastSigChar = "'"; }
    else if (state.inBackTick && char === '`') { state.inBackTick = false; state.lastSigChar = '`'; }
    output += char; i++; continue;
   }



   // --- Doc Comments (Preserve) ---
   if (docBlockStart && docBlockEnd && !state.inCommentOrString) {
    if (text.startsWith(docBlockStart, i)) {
     state.inDocComment = true; output += docBlockStart; i += docBlockStart.length; state.isLineStart = false; continue;
    }
   }
   if (state.inDocComment && text.startsWith(docBlockEnd!, i)) {
    state.inDocComment = false; output += docBlockEnd; i += docBlockEnd!.length; state.lastSigChar = '/'; continue;
   } else if (state.inDocComment) {
    if (char === '\n') state.isLineStart = true; else state.isLineStart = false;
    output += char; i++; continue;
   }

   // --- Block Comments (Remove) ---
   if (blockStart && blockEnd && !state.inCommentOrString) {
    if (text.startsWith(blockStart, i)) {
     state.inBlockComment = true;
     // Lookbehind for cleanliness
     let k = i - 1; let lineS = true;
     while (k >= 0) {
      const c = text[k];
      if (c === '\n' || c === '\r') break;
      if (c !== ' ' && c !== '\t') { lineS = false; break; }
      k--;
     }
     if (lineS) {
      state.isCleanBlock = true;
      state.cleanBlockStartOutputIndex = output.length - (i - (k + 1));
      state.skippedNewlines = 0;
     } else { state.isCleanBlock = false; }
     i += blockStart.length; continue;
    }
   }
   if (state.inBlockComment && text.startsWith(blockEnd!, i)) {
    state.inBlockComment = false;
    i += blockEnd!.length;
    if (state.isCleanBlock) {
     let m = i; let isLineEnd = true; let newlineCount = 0;
     while (m < len) {
      const c = text[m];
      if (c === '\n') { m++; newlineCount++; break; }
      if (c === '\r') { m++; if (m < len && text[m] === '\n') m++; newlineCount++; break; }
      if (c !== ' ' && c !== '\t') { isLineEnd = false; break; }
      m++;
     }
     if (isLineEnd && newlineCount > 0) {
      if (state.cleanBlockStartOutputIndex >= 0) output = output.slice(0, state.cleanBlockStartOutputIndex);
      i = m; state.isLineStart = true;
     } else {
      if (state.skippedNewlines > 0) output += '\n'.repeat(state.skippedNewlines);
     }
    } else {
     // Token safety
     const prev = output.length > 0 ? output[output.length - 1] : '';
     const next = i < len ? text[i] : '';
     if (!/\s/.test(prev) && !/\s/.test(next)) output += ' ';
    }
    state.isCleanBlock = false; continue;
   }
   if (state.inBlockComment) {
    if (char === '\n') { if (state.isCleanBlock) state.skippedNewlines++; else output += '\n'; state.isLineStart = true; }
    i++; continue;
   }

   // --- Line Comments (Remove) ---
   if (lineComment && !state.inCommentOrString) {
    if (text.startsWith(lineComment, i)) {
     state.inLineComment = true;
     // Clean line logic
     let k = i - 1; let lineS = true;
     while (k >= 0) {
      const c = text[k];
      if (c === '\n' || c === '\r') break;
      if (c !== ' ' && c !== '\t') { lineS = false; break; }
      k--;
     }
     if (lineS) {
      const whitespaceLen = i - (k + 1);
      if (output.length >= whitespaceLen) output = output.slice(0, output.length - whitespaceLen);
      state.removeNextNewline = true;
     } else {
      // Inline trailing whitespace
      let j = output.length - 1; let count = 0;
      while (j >= 0 && (output[j] === ' ' || output[j] === '\t')) { count++; j--; }
      if (count > 0) output = output.slice(0, output.length - count);
     }
     i += lineComment.length; continue;
    }
   }
   if (state.inLineComment) {
    if (char === '\n') {
     state.inLineComment = false;
     if (state.removeNextNewline) state.removeNextNewline = false; else output += char;
     state.isLineStart = true;
    }
    i++; continue;
   }


   // --- Regex Literals ---
   if (supportsRegex && !state.inCommentOrString) {
    if (char === '/') {
     let isDivision = false;
     if (/[0-9a-zA-Z_$\]\)'"`]/.test(state.lastSigChar)) isDivision = true;
     if (isDivision) {
      let j = output.length - 1;
      while (j >= 0 && /\s/.test(output[j])) j--;
      let word = '';
      while (j >= 0 && /[a-zA-Z0-9_$]/.test(output[j])) { word = output[j] + word; j--; }
      const regexKeywords = new Set(['return', 'typeof', 'yield', 'throw', 'await', 'case', 'void', 'delete', 'else']);
      if (regexKeywords.has(word)) isDivision = false;
     }
     if (!isDivision) { state.inRegex = true; output += char; i++; state.isLineStart = false; continue; }
    }
   } else if (state.inRegex) {
    if (char === '\\' && i + 1 < len) { output += char + nextChar; i += 2; continue; }
    if (char === '/') { state.inRegex = false; output += char; i++; state.lastSigChar = '/'; continue; }
    if (char === '\n') { state.inRegex = false; output += char; i++; state.isLineStart = true; continue; }
    output += char; i++; continue;
   }

   // --- Normal Code ---
   output += char;
   if (char === '\n') state.isLineStart = true;
   else if (!/\s/.test(char)) { state.lastSigChar = char; state.isLineStart = false; }
   i++;
  }

  // --- Empty Line Consolidation (Post-Process) ---
  if (this.options.maxConsecutiveEmptyLines >= 0) {
   const maxNewlines = this.options.maxConsecutiveEmptyLines + 1;
   if (maxNewlines > 0) {
    const regex = new RegExp(`(\\r?\\n\\s*){${ maxNewlines + 1 },}`, 'g');
    output = output.replace(regex, '\n'.repeat(maxNewlines));
   }
  }


  return output;
 }
}
