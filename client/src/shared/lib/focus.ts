/** Moves focus to the first invalid control after React has rendered the error state. */
export const focusFirstInvalidField = (root: ParentNode = document): void => {
  requestAnimationFrame(() => {
    const field = root.querySelector<HTMLElement>('[aria-invalid="true"]');
    field?.focus();
    field?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
};
