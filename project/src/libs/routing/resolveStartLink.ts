import { buildPath } from './buildPath';
import { START_LINK_SEPARATOR, START_LINKS } from './constants/startLinks';

const ID_PATTERN = /^[A-Za-z0-9-]+$/;

// The address a startapp parameter asks for, or null for one this build does not know: the app then opens on its
// start instead of the missing-page screen.
export function resolveStartLink(startParam: string): string | null {
  const separatorAt = startParam.indexOf(START_LINK_SEPARATOR);
  const kind = separatorAt === -1 ? startParam : startParam.slice(0, separatorAt);
  const id = separatorAt === -1 ? '' : startParam.slice(separatorAt + 1);
  if (!Object.hasOwn(START_LINKS, kind)) {
    return null;
  }
  const link = START_LINKS[kind as keyof typeof START_LINKS];
  if (!('param' in link || 'query' in link)) {
    return id === '' ? buildPath(link.route) : null;
  }
  if (!ID_PATTERN.test(id)) {
    return null;
  }
  return 'query' in link
    ? buildPath(link.route, {}, { [link.query]: id })
    : buildPath(link.route, { [link.param]: id });
}
