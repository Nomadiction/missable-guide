import { START_LINK_SEPARATOR, type START_LINKS } from './constants/startLinks';

// The startapp parameter that opens one record, the way resolveStartLink reads it back.
export function buildStartParam(kind: keyof typeof START_LINKS, id: string): string {
  return `${kind}${START_LINK_SEPARATOR}${id}`;
}
