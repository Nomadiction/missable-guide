// A burst of dots around the control that finished something. It plays once as it appears and leaves nothing behind.
// The words beside it already say that all is done, so it is hidden from a screen reader.
export function Celebration() {
  return <span className="kit-celebration" aria-hidden="true" />;
}
