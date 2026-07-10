import { getCached } from './observationCache.js';

export const getFocusedWindow = async () => {
  return await getCached('focused-window', async () => {
    try {
      const title = await window.lumi.automation.context.getFocusedWindow();
      const owner = await window.lumi.automation.context.getFocusedApplication();
      return { title, owner };
    } catch (err) {
      return { title: null, owner: null };
    }
  });
};

export const hasEditableField = async () => {
  return await getCached('editable-field', async () => {
    try {
      return await window.lumi.automation.context.hasEditableField();
    } catch (err) {
      return false;
    }
  });
};
