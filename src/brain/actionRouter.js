/**
 * actionRouter.js
 * 
 * Takes the Action Queue, validates, dispatches to Skills sequentially, and verifies results.
 * Strictly decoupled execution engine.
 */
import { executeDesktopCommand } from '../skills/desktopSkill.js';
import { executeBrowserCommand } from '../skills/browserSkill.js';
import { executeWritingCommand } from '../skills/writingSkill.js';
import { executeClipboardCommand } from '../skills/clipboardSkill.js';
import { executeMouseCommand } from '../skills/mouseSkill.js';
import { setState, AgentState } from './stateManager.js';
import { verifyExecution } from '../observation/verificationManager.js';
import { dequeue, hasActions } from './actionQueue.js';
import { addExecution, addVerification } from './actionMemory.js';
import { getFusedContext } from './contextFusion.js';

const MAX_RETRIES = 1;

export const dispatchQueue = async () => {
  if (!hasActions()) return;
  
  setState(AgentState.EXECUTING);

  while (hasActions()) {
    const item = dequeue();
    const action = item.type || item.action;
    const params = item.params || {};
    
    let attempt = 0;
    let finalResult = null;

    while (attempt <= MAX_RETRIES) {
      console.log(`[ActionRouter] Dispatching: ${action} (Attempt ${attempt + 1})`);
      let skillResult = { success: false, error: 'Unhandled action' };

      try {
        switch (action) {
          case 'OPEN_APP':
          case 'CLOSE_APP':
            skillResult = await executeDesktopCommand(action, params);
            break;
          case 'OPEN_BROWSER':
          case 'OPEN_WEBSITE':
          case 'OPEN_URL':
          case 'SEARCH_GOOGLE':
          case 'SEARCH_YOUTUBE':
          case 'SEARCH_WEB':
          case 'CLOSE_TAB':
            skillResult = await executeBrowserCommand(action, params);
            break;
          case 'TYPE_TEXT':
          case 'PASTE_TEXT':
          case 'WRITE_EMAIL':
          case 'WRITE_CODE':
            skillResult = await executeWritingCommand(action, params);
            break;
          case 'READ_CLIPBOARD':
          case 'COPY_TEXT':
          case 'READ_SELECTION':
            skillResult = await executeClipboardCommand(action, params);
            break;
          case 'WAIT_WINDOW':
          case 'WAIT_READY':
            setState(AgentState.WAITING);
            await new Promise(r => setTimeout(r, parseInt(params.amount) || 2000));
            skillResult = { success: true };
            break;
          case 'CLICK':
          case 'CLICK_ELEMENT':
          case 'MOUSE_CLICK':
          case 'MOUSE_RIGHT_CLICK':
          case 'RIGHT_CLICK':
          case 'MOUSE_DOUBLE_CLICK':
          case 'DOUBLE_CLICK':
          case 'MOUSE_MOVE':
          case 'MOUSE_SCROLL':
          case 'SCROLL':
          case 'MOUSE_DRAG':
          case 'DRAG_DROP':
          case 'PRESS_KEY':
          case 'KEY_SHORTCUT':
          case 'SHORTCUT':
            skillResult = await executeMouseCommand(action, params);
            break;
          default:
            console.warn(`[ActionRouter] Unhandled action: ${action}`);
            skillResult = { success: true }; // Skip gracefully
        }

        addExecution({ action, params, skillResult, attempt });

        if (skillResult.success) {
          setState(AgentState.VERIFYING);
          const verification = await verifyExecution(action, params);
          addVerification({ action, verification });
          
          if (verification.verified) {
            console.log(`[ActionRouter] Verified ${action}: ${verification.message}`);
            finalResult = { ...skillResult, verified: true };
            break; // Success! Break out of retry loop
          } else {
            console.warn(`[ActionRouter] Verification failed for ${action}: ${verification.message}`);
            skillResult.error = verification.message;
          }
        }
      } catch (err) {
        console.error(`[ActionRouter] Failed on action ${action}`, err);
        skillResult.error = err.message;
      }
      
      attempt++;
      if (attempt <= MAX_RETRIES) {
        console.log(`[ActionRouter] Retrying ${action}...`);
        await new Promise(r => setTimeout(r, 1000));
      } else {
        finalResult = skillResult;
      }
    }

    // If it ultimately failed, halt the queue
    if (finalResult && (!finalResult.success || !finalResult.verified)) {
       console.error(`[ActionRouter] Action ${action} halted due to failure: ${finalResult.error}`);
       setState(AgentState.ERROR, { error: finalResult.error });
       return; // Stop processing the queue
    }
  }

  // At the end of the queue, do a final Context Refresh
  setState(AgentState.OBSERVING);
  await getFusedContext(); // Refreshes and updates memory

  setState(AgentState.IDLE);
};
