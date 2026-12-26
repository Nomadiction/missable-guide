// CloudStorage takes only [A-Za-z0-9_-] in a key, and the version lets a later format live beside this one.
export const PROGRESS_KEY = 'progress_v1';
// Done missions, apart from the counts. check_mark_storage in scripts/id_stability.py checks that the ids of each
// done list below fit one CloudStorage value.
export const MISSIONS_KEY = 'missions_v1';
// Missable facts and the facts that stand for a guide. All of them ticked take more than one value holds, so they may
// go on in up to FACTS_MAX_PARTS values. scripts/id_stability.py measures them by the same number.
export const FACTS_KEY = 'facts_v1';
export const FACTS_MAX_PARTS = 2;
// Map points the player has been to. All of them ticked take more than one value holds, so they may go on in up to
// LOCATIONS_MAX_PARTS values. scripts/id_stability.py measures them by the same number.
export const LOCATIONS_KEY = 'locations_v1';
export const LOCATIONS_MAX_PARTS = 4;
// Steps ticked in the guides that are started and not finished yet. All guides started may take more than one value
// holds, so they may go on in up to STEPS_MAX_PARTS values. scripts/id_stability.py measures them by the same number.
export const STEPS_KEY = 'steps_v1';
export const STEPS_MAX_PARTS = 2;
