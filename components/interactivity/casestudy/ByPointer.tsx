type ByPointerProps = {
  /** What a mouse does. */
  mouse: string;
  /** What a finger does instead. */
  touch: string;
};

/** Says "click" to a mouse and "tap" to a finger. The stylesheet picks, so the server's page is right for both. */
export function ByPointer({ mouse, touch }: ByPointerProps) {
  return (
    <>
      <span className="pointer-coarse:hidden">{mouse}</span>
      <span className="hidden pointer-coarse:inline">{touch}</span>
    </>
  );
}
