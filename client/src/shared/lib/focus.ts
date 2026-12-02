/**
 * Moves focus (and therefore scroll) to the first invalid control
 * after React has rendered the error state.
 */
export const focusFirstInvalidField = (root: ParentNode = document): void => {
  requestAnimationFrame(() => {
    root.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  });
};
