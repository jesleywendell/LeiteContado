const TONE_CLASSES = { mine: 'fill-marca', average: 'fill-tinta/45' } as const;

type BarProps = {
  /** From 0 to 1. */
  share: number;
  tone: keyof typeof TONE_CLASSES;
};

/** A thick rounded bar over a white track. The numbers are always written next to it. */
export function Bar({ share, tone }: BarProps) {
  return (
    <svg aria-hidden className="h-4 w-full overflow-hidden rounded-full [print-color-adjust:exact]">
      <rect width="100%" height="100%" className="fill-white" />
      <rect width={`${Math.min(Math.max(share, 0), 1) * 100}%`} height="100%" rx="8" className={TONE_CLASSES[tone]} />
    </svg>
  );
}
