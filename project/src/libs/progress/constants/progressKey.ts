// CloudStorage takes only [A-Za-z0-9_-] in a key, and the version lets a later format live beside this one.
export const PROGRESS_KEY = 'progress_v1';
// Done missions, apart from the counts. check_mark_storage in scripts/id_stability.py checks that the ids of each
// done list below fit one CloudStorage value.
export const MISSIONS_KEY = 'missions_v1';
// Missable facts ticked off on the chapter screen.
export const FACTS_KEY = 'facts_v1';
// Map points the player has been to.
export const LOCATIONS_KEY = 'locations_v1';
// Steps ticked in the guides that are started and not finished yet.
export const STEPS_KEY = 'steps_v1';
