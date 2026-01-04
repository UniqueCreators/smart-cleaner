import * as assert from 'assert';
import { CommentRemover } from '../../cleaner/CommentRemover';
import { defaultLanguageConfig } from '../../cleaner/LanguageConfig';

suite('String Handling Tests', () => {
 const remover = new CommentRemover(defaultLanguageConfig, {
  keepDocumentation: true,
  removeDebugStatements: false,
  maxConsecutiveEmptyLines: 1,
  removeRegions: false,
  yieldThreshold: 1000
 });

 test('Preserves strings with comment markers', async () => {
  const input = `const s = "// not a comment";`;
  const result = await remover.removeComments(input, 'javascript');
  assert.strictEqual(result, input);
 });

 test('Handles escaped quotes in strings', async () => {
  const input = `const s = "escaped \\" quote // no comment";`;
  const result = await remover.removeComments(input, 'javascript');
  assert.strictEqual(result, input);
 });

 test('Handles nested strings correctly', async () => {
  const input = `const s = "'//'"; // comment`;
  const expected = `const s = "'//'"; `;
  const result = await remover.removeComments(input, 'javascript');
  assert.strictEqual(result, expected);
 });
});
