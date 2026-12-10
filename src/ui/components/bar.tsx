/** A thick rounded bar over a white track. */
export function Bar({ share }: { share: number }) {
  return (
    <svg aria-hidden className="h-4 w-full overflow-hidden rounded-full [print-color-adjust:exact]">
      <rect width="100%" height="100%" className="fill-white" />
      <rect width={`${share * 100}%`} height="100%" rx="8" className="fill-marca" />
    </svg>
  );
}
