// Copies of CloudStorage values sit under this prefix in localStorage, then the Telegram user id, then the key.
export const DEVICE_COPY_PREFIX = 'cloud_copy:';

// How long a CloudStorage read may take before an existing device copy answers instead.
export const CLOUD_READ_TIMEOUT_MS = 3000;
