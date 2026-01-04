import * as vscode from 'vscode';
import { CommentRemover } from './cleaner/CommentRemover';
import { CommentStyle, defaultLanguageConfig } from './cleaner/LanguageConfig';

export function activate(context: vscode.ExtensionContext) {
	let disposable = vscode.commands.registerCommand('smart-cleaner.removeComments', async () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {
			vscode.window.showInformationMessage('Open a file first to remove comments.');
			return;
		}

		// Reload config on every execution to pick up changes
		const config = vscode.workspace.getConfiguration('smartCleaner');
		const userLanguages = config.get<Record<string, CommentStyle>>('languages') || {};
		const mergedConfig = { ...defaultLanguageConfig, ...userLanguages };

		const options = {
			keepDocumentation: config.get<boolean>('keepDocumentation', true),
			removeDebugStatements: config.get<boolean>('removeDebugStatements', false),
			maxConsecutiveEmptyLines: config.get<number>('maxConsecutiveEmptyLines', 1),
			removeRegions: config.get<boolean>('removeRegions', false),
			yieldThreshold: config.get<number>('yieldThreshold', 5000)
		};

		const statusBarTimeout = config.get<number>('statusBarMessageTimeout', 3000);

		const commentRemover = new CommentRemover(mergedConfig, options);

		const document = editor.document;
		const text = document.getText();
		const languageId = document.languageId;

		await vscode.window.withProgress(
			{
				location: vscode.ProgressLocation.Notification,
				title: 'Removing comments...',
				cancellable: true,
			},
			async (progress, token) => {
				try {
					const startTime = Date.now();
					const newText = await commentRemover.removeComments(text, languageId, token);

					if (newText === text) {
						vscode.window.setStatusBarMessage('No comments to remove', statusBarTimeout);
						return;
					}

					// Apply edit
					const success = await editor.edit((editBuilder) => {
						const range = new vscode.Range(
							document.positionAt(0),
							document.positionAt(text.length)
						);
						editBuilder.replace(range, newText);
					});

					if (success) {
						const duration = Date.now() - startTime;
						vscode.window.setStatusBarMessage(`Comments removed in ${ duration }ms`, statusBarTimeout);
					}
				} catch (e) {
					if (e instanceof Error && e.message === 'Cancelled') {
						vscode.window.setStatusBarMessage('Operation cancelled', statusBarTimeout);
					} else if (e instanceof vscode.CancellationError) {
						vscode.window.setStatusBarMessage('Operation cancelled', statusBarTimeout);
					} else {
						vscode.window.showErrorMessage(`Error removing comments: ${ e }`);
					}
				}
			}
		);
	});

	context.subscriptions.push(disposable);
}

export function deactivate() { }