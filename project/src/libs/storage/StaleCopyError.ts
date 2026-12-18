// A save refused because the cloud changed after the app was given the device copy: the record has to be read again.
export class StaleCopyError extends Error {
  constructor(key: string) {
    super(`"${key}" changed in CloudStorage since the device copy was read`);
    this.name = 'StaleCopyError';
  }
}
