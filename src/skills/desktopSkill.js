/**
 * desktopSkill.js
 * 
 * Handles OS-level interactions securely by delegating to the IPC bridge.
 * The actual child_process logic runs in main.js to keep the renderer sandboxed.
 */

export async function executeDesktopCommand(intentText) {
  const text = intentText.toLowerCase();
  let cmd = '';

  if (text.includes('chrome')) {
    cmd = 'start chrome';
  } else if (text.includes('vs code') || text.includes('vscode')) {
    cmd = 'code';
  } else if (text.includes('explorer')) {
    cmd = 'explorer';
  } else if (text.includes('downloads')) {
    cmd = 'explorer %USERPROFILE%\\Downloads';
  } else if (text.includes('calculator') || text.includes('calc')) {
    cmd = 'calc';
  } else if (text.includes('shutdown')) {
    return "I cannot shut down your computer without a dedicated confirmation prompt.";
  } else if (text.includes('restart')) {
    return "I cannot restart your computer without a dedicated confirmation prompt.";
  } else {
    return `I don't know how to open that yet: ${intentText}`;
  }

  try {
    const result = await window.lumi.executeCommand(cmd);
    if (result.success) {
      return `I have opened it for you.`;
    } else {
      return `I tried to open it, but ran into an error: ${result.error}`;
    }
  } catch (err) {
    return `Failed to execute command: ${err.message}`;
  }
}
