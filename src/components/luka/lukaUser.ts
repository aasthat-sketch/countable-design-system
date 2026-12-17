/**
 * The signed-in user as Luka shows them (avatars in threads).
 * Mirrors the profile shown in the platform header until a real user source exists.
 */
export const LUKA_USER_NAME = "Praveen D.";

export const lukaUserInitial = (name: string = LUKA_USER_NAME) =>
  (name.trim().match(/\p{L}/u)?.[0] ?? "?").toUpperCase();
