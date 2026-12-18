import type { Page } from '@playwright/test';

// Keys of the fake CloudStorage in the page's localStorage, apart from the browser storage the app uses outside
// Telegram, so a test can tell which of the two the app wrote to.
export const CLOUD_PREFIX = 'fake-cloud:';

// Requests the fake had no answer for. The SDK waits for an answer, so one left here is a mount that hangs.
export const UNANSWERED_KEY = '__unansweredTelegramRequests';

// Set to "1" in localStorage and CloudStorage reads go unanswered, as they do inside Telegram without a network.
export const SILENT_CLOUD_KEY = 'fake-cloud-silent';

interface LaunchOptions {
  languageCode: string;
  startParam?: string;
}

// The hash a Telegram client opens a Mini App with. The SDK needs hash and signature present, the app checks neither.
export function buildLaunchHash({ languageCode, startParam }: LaunchOptions): string {
  const user = JSON.stringify({ id: 1, first_name: 'Tester', language_code: languageCode });
  const initData = new URLSearchParams({ user, auth_date: '1765500000', hash: 'test', signature: 'test' }).toString();
  const params = new URLSearchParams({
    tgWebAppData: initData,
    tgWebAppVersion: '8.0',
    tgWebAppPlatform: 'android',
    tgWebAppThemeParams: '{}',
    ...(startParam === undefined ? {} : { tgWebAppStartParam: startParam }),
  });
  return `#${params.toString()}`;
}

// Stands in for the Android client: answers CloudStorage, the safe areas, the viewport and the theme the way
// Telegram does, through window.Telegram.WebView.receiveEvent, which the SDK installs before its first call.
export async function installFakeTelegram(page: Page, cloud: Record<string, string> = {}): Promise<void> {
  await page.addInitScript(
    ({ prefix, unansweredKey, silentKey, seed }) => {
      // The limits Telegram puts on CloudStorage, so a key or value the client refuses fails here too.
      const KEY_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;
      const VALUE_LIMIT = 4096;
      const NO_INSETS = { top: 0, bottom: 0, left: 0, right: 0 };
      for (const [key, value] of Object.entries(seed)) {
        if (localStorage.getItem(prefix + key) === null) {
          localStorage.setItem(prefix + key, value);
        }
      }
      const unanswered: string[] = [];
      Object.assign(window, { [unansweredKey]: unanswered });
      const reply = (type: string, data: unknown) => {
        setTimeout(() => {
          const telegram = (
            window as unknown as { Telegram: { WebView: { receiveEvent: (t: string, d: unknown) => void } } }
          ).Telegram;
          telegram.WebView.receiveEvent(type, data);
        }, 0);
      };
      interface CloudParams {
        keys?: string[];
        key?: string;
        value?: string;
      }
      const runCloudMethod = (method: string, params: CloudParams): { result: unknown } | { error: string } => {
        const keys = params.keys ?? (params.key === undefined ? [] : [params.key]);
        if (!keys.every((key) => KEY_PATTERN.test(key))) {
          return { error: 'KEY_INVALID' };
        }
        if (method === 'getStorageValues') {
          return { result: Object.fromEntries(keys.map((key) => [key, localStorage.getItem(prefix + key) ?? ''])) };
        }
        if (method === 'saveStorageValue') {
          if ((params.value ?? '').length > VALUE_LIMIT) {
            return { error: 'VALUE_TOO_LONG' };
          }
          localStorage.setItem(prefix + String(params.key), params.value ?? '');
          return { result: true };
        }
        if (method === 'deleteStorageValues') {
          keys.forEach((key) => localStorage.removeItem(prefix + key));
          return { result: true };
        }
        return { error: 'UNKNOWN_METHOD' };
      };
      const answers: Record<string, (data: Record<string, unknown>) => void> = {
        web_app_invoke_custom_method: (data) => {
          if (localStorage.getItem(silentKey) === '1' && data['method'] === 'getStorageValues') {
            return;
          }
          reply('custom_method_invoked', {
            req_id: data['req_id'],
            ...runCloudMethod(String(data['method']), data['params'] as CloudParams),
          });
        },
        web_app_request_safe_area: () => reply('safe_area_changed', NO_INSETS),
        web_app_request_content_safe_area: () => reply('content_safe_area_changed', NO_INSETS),
        web_app_request_viewport: () =>
          reply('viewport_changed', {
            height: window.innerHeight,
            width: window.innerWidth,
            is_expanded: true,
            is_state_stable: true,
          }),
        web_app_request_theme: () => reply('theme_changed', { theme_params: {} }),
      };
      Object.assign(window, {
        TelegramWebviewProxy: {
          postEvent(type: string, json?: string) {
            const answer = answers[type];
            if (answer) {
              answer(json ? (JSON.parse(json) as Record<string, unknown>) : {});
            } else if (type.startsWith('web_app_request_')) {
              unanswered.push(type);
            }
          },
        },
      });
    },
    { prefix: CLOUD_PREFIX, unansweredKey: UNANSWERED_KEY, silentKey: SILENT_CLOUD_KEY, seed: cloud },
  );
}
