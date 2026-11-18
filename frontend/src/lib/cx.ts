/** Joins class names, skipping falsy values: cx("a", cond && "b") */
export const cx = (...names: Array<string | false | null | undefined>) => names.filter(Boolean).join(" ");
