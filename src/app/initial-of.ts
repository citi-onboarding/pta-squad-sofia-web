// The first letter of a name, for the round account badge.
export function initialOf(name: string): string {
  return name.trim().charAt(0).toUpperCase();
}
