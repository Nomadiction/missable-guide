const MAX_TRIES = 3;
const PAUSE_MS = 700;
// How long the page may stay empty for one request.
const ANSWER_TIMEOUT_MS = 5000;

// Asks again for the style files that did not arrive, since a weak network may drop one of them and still bring the
// scripts, and the screens would come up as bare text. Resolves at once when every file is there. After the last try, or
// when a request stays silent, it resolves anyway: the words of the guide without their look are worth more than an
// empty page, and a late file still dresses them.
export async function reloadFailedStyles(page: Document): Promise<void> {
  for (let attempt = 0; attempt < MAX_TRIES; attempt += 1) {
    const links = [...page.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')];
    const failed = links.filter((link) => !hasRules(link));
    if (failed.length === 0) {
      return;
    }
    if (attempt > 0) {
      await wait(PAUSE_MS);
    }
    const isAnswered = Promise.all(failed.map(requestAgain)).then(() => true);
    if (!(await Promise.race([isAnswered, wait(ANSWER_TIMEOUT_MS).then(() => false)]))) {
      return;
    }
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// A dropped file leaves an empty sheet behind, or one the browser does not let a script read.
function hasRules({ sheet }: HTMLLinkElement): boolean {
  try {
    return sheet !== null && sheet.cssRules.length > 0;
  } catch {
    return false;
  }
}

function requestAgain(link: HTMLLinkElement): Promise<void> {
  // Browsers do not repeat a request for the same element, and a copy of it is a new one.
  const copy = link.cloneNode() as HTMLLinkElement;
  const answered = new Promise<void>((resolve) => {
    copy.addEventListener('load', () => resolve());
    copy.addEventListener('error', () => resolve());
  });
  link.replaceWith(copy);
  return answered;
}
