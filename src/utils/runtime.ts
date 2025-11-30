import type { BackgroundResponse, RuntimeMessage, RuntimeResponsePayloads } from '../messages';

type MessageByType<T extends RuntimeMessage['type']> = Extract<RuntimeMessage, { type: T }>;

function sendMessage<T extends RuntimeMessage['type']>(
  message: MessageByType<T>,
): Promise<BackgroundResponse<RuntimeResponsePayloads[T]>> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(response as BackgroundResponse<RuntimeResponsePayloads[T]>);
    });
  });
}

export async function request<T extends RuntimeMessage['type']>(
  message: MessageByType<T>,
): Promise<RuntimeResponsePayloads[T]> {
  const response = await sendMessage(message);
  if (!response.ok) {
    throw new Error(response.error ?? 'Unknown error');
  }
  return response.data as RuntimeResponsePayloads[T];
}

