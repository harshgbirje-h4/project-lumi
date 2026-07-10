export const getClipboardText = async () => {
  try {
    return await window.lumi.automation.clipboard.readText();
  } catch (err) {
    return "";
  }
};
