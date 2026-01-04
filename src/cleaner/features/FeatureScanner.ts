import { ScannerState } from '../core/ScannerState';

export class FeatureScanner {
 constructor(
  private debugPatterns: RegExp[],
  private regionStart: string[],
  private regionEnd: string[]
 ) { }

 public checkLineFeatures(
  text: string,
  i: number,
  len: number,
  state: ScannerState
 ): { shouldSkipLine: boolean; nextIndex: number } {
  // Optimization: Early exit if features not enabled
  if (this.debugPatterns.length === 0 && this.regionStart.length === 0 && this.regionEnd.length === 0) {
   return { shouldSkipLine: false, nextIndex: i };
  }

  // Only check at line start and if strictly outside code features
  if (!state.isLineStart || state.inCommentOrString) {
   return { shouldSkipLine: false, nextIndex: i };
  }

  let eol = i;
  while (eol < len && text[eol] !== '\n' && text[eol] !== '\r') eol++;

  // Region Check
  if (this.regionStart.length > 0 || this.regionEnd.length > 0) {
   let k = i;
   while (k < eol && (text[k] === ' ' || text[k] === '\t')) k++;

   if (k < eol) {
    const lineContent = text.slice(k, eol);
    let isRegion = false;

    // Helper to check startsWith for array
    for (const s of this.regionStart) if (lineContent.startsWith(s)) { isRegion = true; break; }
    if (!isRegion) {
     for (const s of this.regionEnd) if (lineContent.startsWith(s)) { isRegion = true; break; }
    }

    if (isRegion) {
     // Skip line + newline
     let next = eol;
     if (text[eol] === '\r' && eol + 1 < len && text[eol + 1] === '\n') next++;
     return { shouldSkipLine: true, nextIndex: next + 1 };
    }
   }
  }

  // Debug Check
  if (this.debugPatterns.length > 0) {
   const restOfLine = text.slice(i, eol);
   for (const pat of this.debugPatterns) {
    if (pat.test(restOfLine)) {
     // Skip line + newline
     let next = eol;
     if (text[eol] === '\r' && eol + 1 < len && text[eol + 1] === '\n') next++;
     return { shouldSkipLine: true, nextIndex: next + 1 };
    }
   }
  }

  return { shouldSkipLine: false, nextIndex: i };
 }
}
