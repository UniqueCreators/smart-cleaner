import * as assert from 'assert';
import { CommentRemover } from '../../cleaner/CommentRemover';
import { defaultLanguageConfig } from '../../cleaner/LanguageConfig';

suite('Smart Features Tests', () => {
      const defaultOptions = {
            keepDocumentation: true,
            removeDebugStatements: false,
            maxConsecutiveEmptyLines: 1,
            removeRegions: false,
            yieldThreshold: 1000
      }; // Logger is optional, so this is fine.
      const remover = new CommentRemover(defaultLanguageConfig, defaultOptions);

      test('Preserves JSDocs documentation', async () => {
            const input = `
        /**
         * Documentation
         */
        function foo() {}
        // code comment
        `;
            const result = await remover.removeComments(input, 'javascript');
            assert.strictEqual(result.includes('/**'), true);
            assert.strictEqual(result.includes('Documentation'), true);
            assert.strictEqual(result.includes('// code comment'), false);
      });

      test('Removes debug statements when enabled', async () => {
            const removerDebug = new CommentRemover(defaultLanguageConfig, {
                  ...defaultOptions,
                  removeDebugStatements: true
            });
            const input = `
        console.log("debug");
        const a = 1;
        console.error("error");
        `;
            const expected = `const a = 1;`;
            const result = await removerDebug.removeComments(input, 'javascript');
            assert.strictEqual(result.trim(), expected);
      });

      test('Removes regions when enabled', async () => {
            const removerRegions = new CommentRemover(defaultLanguageConfig, {
                  ...defaultOptions,
                  removeRegions: true
            });
            const input = `
        #region My Region
        const a = 1;
        #endregion
        `;
            const expected = `const a = 1;`;
            const result = await removerRegions.removeComments(input, 'javascript');
            assert.strictEqual(result.trim(), expected);
      });

      test('Collapses empty lines (Max 1)', async () => {
            const input = `
        const a = 1;
        
        
        
        const b = 2;
        `;
            const result = await remover.removeComments(input, 'javascript');
            assert.strictEqual(result.includes('\n\n\n'), false);
            assert.strictEqual(result.includes('const a = 1;'), true);
            assert.strictEqual(result.includes('const b = 2;'), true);
      });

      test('Collapses empty lines (Max 0)', async () => {
            const removerCompact = new CommentRemover(defaultLanguageConfig, {
                  ...defaultOptions,
                  maxConsecutiveEmptyLines: 0
            });
            const input = `
        const a = 1;
        
        
        const b = 2;
        `;
            const result = await removerCompact.removeComments(input, 'javascript');
            assert.strictEqual(result.includes('\n\n'), false);
            assert.strictEqual(result.includes('const a = 1;'), true);
      });

      test('Handles Block Comments with Newlines (Consolidation)', async () => {
            const input = `
            /*
             * Multiline
             */
            code();
            `;
            const result = await remover.removeComments(input, 'javascript');
            assert.strictEqual(result.includes('/*'), false);
            assert.strictEqual(result.includes('code();'), true);
            // Ensure excessive newlines are gone
            assert.strictEqual(result.includes('\n\n\n\n'), false);
      });
});
