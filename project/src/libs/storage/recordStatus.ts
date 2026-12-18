// A failed read is kept apart from "nothing stored": saving after it would overwrite a record that could not be read.
export type RecordStatus = 'loading' | 'failed' | 'ready';
