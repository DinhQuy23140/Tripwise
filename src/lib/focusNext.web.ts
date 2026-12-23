/** "Next" on the keyboard moves to the field below. */
export function focusNext() {
  const fields = [...document.querySelectorAll<HTMLElement>('input, textarea')].filter((field) => field.offsetParent !== null);
  const at = fields.indexOf(document.activeElement as HTMLElement);
  fields[at + 1]?.focus();
}
