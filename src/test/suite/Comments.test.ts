import * as assert from 'assert';
import { CommentRemover } from '../../cleaner/CommentRemover';
import { defaultLanguageConfig } from '../../cleaner/LanguageConfig';

suite('Basic Comment Removal Tests', () => {
      const remover = new CommentRemover(defaultLanguageConfig, {
            keepDocumentation: true,
            removeDebugStatements: false,
            maxConsecutiveEmptyLines: 1,
            removeRegions: false,
            yieldThreshold: 1000
      });

      test('Removes C-style line comments', async () => {
            const input = `const a = 1; // comment`;
            const expected = `const a = 1; `;
            const result = await remover.removeComments(input, 'javascript');
            assert.strictEqual(result, expected);
      });

      test('Removes C-style block comments', async () => {
            const input = `/* comment */ const a = 1;`;
            const expected = ` const a = 1;`;
            const result = await remover.removeComments(input, 'javascript');
            assert.strictEqual(result, expected);
      });

      test('Removes comment-only lines completely', async () => {
            const input = `
        // comment
        code();`;
            const expected = `
        code();`;
            const result = await remover.removeComments(input, 'javascript');
            assert.strictEqual(result, expected);
      });

      test('Preserves newline for inline comments', async () => {
            const input = `const a = 1; // comment\nconst b = 2;`;
            const expected = `const a = 1; \nconst b = 2;`;
            const result = await remover.removeComments(input, 'javascript');
            assert.strictEqual(result, expected);
      });

      test('Removes trailing whitespace from inline comments', async () => {
            const input = `const greet = "Hi";  // Comment`;
            const expected = `const greet = "Hi";`;
            const result = await remover.removeComments(input, 'javascript');
            assert.strictEqual(result, expected);
      });

      test('Does not confuse comments with regex literals', async () => {
            const input = `
        // This is a comment
        /* Let's test whether it removes
        or not. */
        const code = \`// This is a code line.\`
        `;
            const result = await remover.removeComments(input, 'javascript');
            assert.strictEqual(result.includes('// This is a comment'), false);
            assert.strictEqual(result.includes('/*'), false);
            assert.strictEqual(result.includes('// This is a code line.'), true);
      });
});
