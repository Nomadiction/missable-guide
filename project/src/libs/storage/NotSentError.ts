// A save refused before anything was sent, so its value can never turn up in the storage later.
export class NotSentError extends Error {
  constructor(key: string) {
    super(`No network to save "${key}"`);
    this.name = 'NotSentError';
  }
}
