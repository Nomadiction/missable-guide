// The one error every bundle request throws, so a screen reads status without casting.
export class BundleRequestError extends Error {
  readonly status: number;
  // The file name at the end of the address, as the manifest lists it.
  readonly fileName: string;

  constructor(url: string, status: number) {
    super(`Request for ${url} failed with status ${status}`);
    this.name = 'BundleRequestError';
    this.status = status;
    this.fileName = url.slice(url.lastIndexOf('/') + 1);
  }
}
