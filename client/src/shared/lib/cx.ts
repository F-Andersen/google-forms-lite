/** Joins truthy class names: cx('a', cond && 'b', undefined) -> 'a b'. */
export const cx = (...classNames: ReadonlyArray<string | false | null | undefined>): string =>
  classNames.filter(Boolean).join(' ');
