/** A thin horizontal bar: square where it starts, rounded where the value ends. */
export function Bar({ share }: { share: number }) {
  return (
    <svg aria-hidden className="h-3 w-full border-l-2 border-slate-400 [print-color-adjust:exact]">
      <rect width={`${share * 100}%`} height="100%" rx="4" className="fill-leite" />
      <rect width={share > 0 ? 4 : 0} height="100%" className="fill-leite" />
    </svg>
  );
}
