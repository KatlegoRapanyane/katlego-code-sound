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
        if (err) {console.error('Sound error:', err);}
    });
}

function playFailed(extPath: string) {
    stopAudio();
    const p = path.join(extPath, 'media', 'failed_fixed.mp3');
    currentAudio = player.play(p, (err: any) => {
        if (err) {console.error('Sound error:', err);}
    });
}

const ERROR_PATTERNS = [
    /error:/i, /syntaxerror/i, /typeerror/i, /nameerror/i,
    /valueerror/i, /indexerror/i, /attributeerror/i,
    /importerror/i, /modulenotfounderror/i, /exception/i,
    /traceback/i, /npm err/i, /uncaughtexception/i,
    /compilation failed/i, /build failed/i,
    /exit code [1-9]/i, /process exited with code [1-9]/i,
];

const SUCCESS_PATTERNS = [
    /successfully/i, /compiled successfully/i, /build succeeded/i,
    /tests passed/i, /server running/i, /listening on/i,
    /done in/i, /finished/i,
    /exit code 0/i, /process exited with code 0/i,
];

export function activate(context: vscode.ExtensionContext) {
    console.log('Katlego Code Sound is ACTIVE 🔊');

    // Works for Python, JS, TS, Java, C++, HTML, CSS and more
    context.subscriptions.push(
        vscode.languages.onDidChangeDiagnostics(() => {
            let errorCount = 0;
            vscode.languages.getDiagnostics().forEach(([_, diags]) => {
                diags.forEach(d => {
                    if (d.severity === vscode.DiagnosticSeverity.Error) {
                        errorCount++;
                    }
                });
            });

            if (errorCount === 0 && hasErrors) {
                playSuccess(context.extensionPath);
                hasErrors = false;
            } else if (errorCount > 0 && !hasErrors) {
                playFailed(context.extensionPath);
                hasErrors = true;
            }
        })
    );

    // Catches VS Code tasks (build/test/run tasks)
    context.subscriptions.push(
        vscode.tasks.onDidEndTaskProcess(event => {
            if (event.exitCode === 0) {
                if (hasErrors) {
                    playSuccess(context.extensionPath);
                    hasErrors = false;
                }
            } else if (event.exitCode !== undefined && event.exitCode !== 0) {
                if (!hasErrors) {
                    playFailed(context.extensionPath);
                    hasErrors = true;
                }
            }
        })
    );

    // Terminal data — works in VS Code 1.93+
    if ((vscode.window as any).onDidWriteTerminalData) {
        context.subscriptions.push(
            (vscode.window as any).onDidWriteTerminalData((event: any) => {
                const text = event.data;
                for (const pattern of ERROR_PATTERNS) {
                    if (pattern.test(text)) {
                        if (!hasErrors) { playFailed(context.extensionPath); hasErrors = true; }
                        return;
                    }
                }
                for (const pattern of SUCCESS_PATTERNS) {
                    if (pattern.test(text)) {
                        if (hasErrors) { playSuccess(context.extensionPath); hasErrors = false; }
                        return;
                    }
                }
            })
        );
    }
}

export function deactivate() { stopAudio(); }
