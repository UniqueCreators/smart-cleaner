import * as assert from 'assert';
import { CommentRemover } from '../../cleaner/CommentRemover';
import { defaultLanguageConfig } from '../../cleaner/LanguageConfig';

suite('Language Support Tests', () => {
 const remover = new CommentRemover(defaultLanguageConfig, {
  keepDocumentation: true,
  removeDebugStatements: false,
  maxConsecutiveEmptyLines: 1,
  removeRegions: false,
  yieldThreshold: 1000
 });

 test('Handles Python hash comments', async () => {
  const input = `a = 1 # comment`;
  const expected = `a = 1 `;
  const result = await remover.removeComments(input, 'python');
  assert.strictEqual(result, expected);
 });

 test('Preserves regex literals', async () => {
  const input = `const r = /\\/* comment *\\//;`;
  const result = await remover.removeComments(input, 'javascript');
  assert.strictEqual(result, input);
 });

 test('Replaces inline block comment with space in JS', async () => {
  const input = `const/* comment */value = 1;`;
  const expected = `const value = 1;`;
  const result = await remover.removeComments(input, 'javascript');
  assert.strictEqual(result, expected);
 });
});
