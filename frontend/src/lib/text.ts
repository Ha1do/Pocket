/** "вторник" -> "Вторник" (Russian date-fns names are lowercase) */
export const capitalize = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
