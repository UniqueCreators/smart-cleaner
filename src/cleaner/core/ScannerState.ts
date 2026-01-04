export class ScannerState {
 // Quote State
 public inSingleQuote = false;
 public inDoubleQuote = false;
 public inBackTick = false;
 public inRegex = false;

 // Comment State
 public inBlockComment = false;
 public inDocComment = false;
 public inLineComment = false;

 // Block Cleaning State
 public isCleanBlock = false;
 public cleanBlockStartOutputIndex = 0;
 public skippedNewlines = 0;

 // Line Cleaning State
 public removeNextNewline = false;

 // Context
 public lastSigChar = ';';
 public isLineStart = true;
 public iterations = 0;

 reset() {
  this.inSingleQuote = false;
  this.inDoubleQuote = false;
  this.inBackTick = false;
  this.inRegex = false;
  this.inBlockComment = false;
  this.inDocComment = false;
  this.inLineComment = false;
  this.isCleanBlock = false;
  this.cleanBlockStartOutputIndex = 0;
  this.skippedNewlines = 0;
  this.removeNextNewline = false;
  this.lastSigChar = ';';
  this.isLineStart = true;
  this.iterations = 0;
 }

 get inString(): boolean {
  return this.inSingleQuote || this.inDoubleQuote || this.inBackTick;
 }

 get inCommentOrString(): boolean {
  return this.inString || this.inBlockComment || this.inDocComment || this.inLineComment || this.inRegex;
 }
}
