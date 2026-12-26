// A save refused because the storage changed after the app was given the value: the record has to be read again.
export class StaleCopyError extends Error {
  constructor(key: string) {
    super(`"${key}" changed in the storage since it was read`);
    this.name = 'StaleCopyError';
  }
}
