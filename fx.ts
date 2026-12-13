/**
 * Tiny bridge so any component can trigger particle effects on the shared
 * FX canvas (owned by <CursorFX />) without prop drilling.
 */
export const fx: { explode: (x: number, y: number) => void } = {
  explode: () => {},
};
