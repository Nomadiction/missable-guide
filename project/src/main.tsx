import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createHashRouter } from 'react-router';

import { App } from './app/App';
import { APP_ROUTES } from './app/routes';
import './libs/kit/tokens.css';
import './libs/kit/kit.css';
import { registerOfflineCache } from './libs/offline/registerOfflineCache';
import { reloadFailedStyles } from './libs/offline/reloadFailedStyles';
import { createQueryClient } from './libs/query/createQueryClient';
import { createBrowserStorage } from './libs/storage/createBrowserStorage';
import { readLocalStorage } from './libs/storage/readLocalStorage';
import { createTelegramStorage } from './libs/telegram/createTelegramStorage';
import { initTelegram } from './libs/telegram/initTelegram';

const insideTelegram = initTelegram();
const storage = (insideTelegram ? createTelegramStorage() : null) ?? createBrowserStorage(readLocalStorage());
// Hash addresses, since GitHub Pages cannot send every path to index.html and a reload must land on the same screen.
const router = createHashRouter(APP_ROUTES);
const rootElement = document.getElementById('root');

if (rootElement) {
  void reloadFailedStyles(document).then(() =>
    createRoot(rootElement).render(
      <StrictMode>
        <App router={router} queryClient={createQueryClient()} storage={storage} />
      </StrictMode>,
    ),
  );
}

// Only the built app: in development the worker would serve stale modules over the dev server's fresh ones.
if (import.meta.env.PROD) {
  // Undefined outside a secure context, though the DOM types promise it.
  void registerOfflineCache(navigator.serviceWorker as ServiceWorkerContainer | undefined);
}
