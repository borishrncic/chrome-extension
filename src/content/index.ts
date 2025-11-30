import { detectContent } from './detector';

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'COLLECT_PAGE_DATA') {
    try {
      const payload = detectContent();
      sendResponse({ type: 'PAGE_DATA_RESPONSE', payload });
    } catch (error) {
      console.error('WP DropShot detection failed', error);
      sendResponse({ type: 'PAGE_DATA_RESPONSE', payload: null });
    }
  }

  return true;
});

