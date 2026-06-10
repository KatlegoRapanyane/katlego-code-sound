import * as vscode from 'vscode';
import * as path from 'path';
const player = require('play-sound')({ player: "afplay" });

let currentAudio: any = null;
let hasErrors = false;

function stopAudio() {
    if (currentAudio && currentAudio.kill) {
        currentAudio.kill();
        currentAudio = null;
    }
}

function playSuccess(extPath: string) {
    stopAudio();
    const p = path.join(extPath, 'media', 'success_fixed.mp3');
    currentAudio = player.play(p, (err: any) => {
        if (err) console.error('Sound error:', err);
    });
}

function playFailed(extPath: string) {
    stopAudio();
    const p = path.join(extPath, 'media', 'failed_fixed.mp3');
    currentAudio = player.play(p, (err: any) => {
        if (err) console.error('Sound error:', err);
    });
}

function getErrorCount(): number {
    let count = 0;
    vscode.languages.getDiagnostics().forEach(([_, diags]) => {
        diags.forEach(d => {
            if (d.severity === vscode.DiagnosticSeverity.Error) {
                count++;
            }
        });
    });
    return count;
}

export function activate(context: vscode.ExtensionContext) {
    console.log('Katlego Code Sound is ACTIVE 🔊');

    // Only trigger on file SAVE — not on every keystroke
    context.subscriptions.push(
        vscode.workspace.onDidSaveTextDocument(() => {
            // Small delay to let diagnostics update after save
            setTimeout(() => {
                const errorCount = getErrorCount();

                if (errorCount === 0 && hasErrors) {
                    // Errors were fixed — play success
                    playSuccess(context.extensionPath);
                    hasErrors = false;
                } else if (errorCount > 0 && !hasErrors) {
                    // New errors appeared — play fail
                    playFailed(context.extensionPath);
                    hasErrors = true;
                } else if (errorCount === 0 && !hasErrors) {
                    // Saved with no errors — play success
                    playSuccess(context.extensionPath);
                }
            }, 1500);
        })
    );

    // Task runner — plays when you run Python/JS/any task
    context.subscriptions.push(
        vscode.tasks.onDidEndTaskProcess(event => {
            if (event.exitCode === 0) {
                playSuccess(context.extensionPath);
                hasErrors = false;
            } else if (event.exitCode !== undefined && event.exitCode !== 0) {
                playFailed(context.extensionPath);
                hasErrors = true;
            }
        })
    );
}

export function deactivate() { stopAudio(); }
