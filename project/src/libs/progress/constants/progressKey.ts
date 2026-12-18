// CloudStorage takes only [A-Za-z0-9_-] in a key, and the version lets a later format live beside this one.
export const PROGRESS_KEY = 'progress_v1';
// Done missions live apart from the counts; check_mark_storage in scripts/id_stability.py checks they fit one value.
export const MISSIONS_KEY = 'missions_v1';
