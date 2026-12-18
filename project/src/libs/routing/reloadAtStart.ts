import { ROUTES } from './constants/routes';

// A crash may come from state a reload clears, so the way out loads the page again on the home screen. A link
// cannot do it under the hash router: a click on "#/" while on "#/" neither reloads nor navigates.
export function reloadAtStart(location: Pick<Location, 'hash' | 'reload'> = window.location): void {
  location.hash = ROUTES.home;
  location.reload();
}
