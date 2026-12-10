import type { ComponentType, ReactNode, SVGProps } from 'react';

export type Icon = ComponentType<SVGProps<SVGSVGElement>>;

function Pictogram({ children, ...props }: SVGProps<SVGSVGElement> & { children: ReactNode }) {
  return (
    <svg viewBox="0 0 48 48" fill="currentColor" {...props}>
      {children}
    </svg>
  );
}

/** The milk churn carried to the tank. */
export function ChurnPictogram(props: SVGProps<SVGSVGElement>) {
  return (
    <Pictogram {...props}>
      <path d="M18 3h12a2 2 0 0 1 2 2v4H16V5a2 2 0 0 1 2-2Zm1 8h10v5c0 3 9 4 9 11v15a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3V27c0-7 9-8 9-11v-5Z" />
      <path d="M17 13c-6 0-8 4-7 9M31 13c6 0 8 4 7 9" fill="none" stroke="currentColor" strokeWidth="3" />
    </Pictogram>
  );
}

/** A producer wearing a leather hat with the brim turned up. */
export function ProducerPictogram(props: SVGProps<SVGSVGElement>) {
  return (
    <Pictogram {...props}>
      <path d="M3 11c5 7 12 8 21 8s16-1 21-8c1 10-8 13-21 13S2 21 3 11Z" />
      <path d="M13 17c0-8 4-13 11-13s11 5 11 13Z" />
      <path d="M15 26h18c0 7-4 11-9 11s-9-4-9-11ZM7 46c1-6 8-8 17-8s16 2 17 8Z" />
    </Pictogram>
  );
}

/** The community cooling tank. */
export function TankPictogram(props: SVGProps<SVGSVGElement>) {
  return (
    <Pictogram {...props}>
      <rect x="2" y="12" width="44" height="25" rx="12.5" />
      <path d="M17 6h14v7H17ZM9 33h6l-3 11H7ZM33 33h6l2 11h-5Z" />
      <path d="M24 17s-6 7-6 10.500a6 6 0 0 0 12 0C30 24 24 17 24 17Z" fill="white" />
    </Pictogram>
  );
}

export function CowPictogram(props: SVGProps<SVGSVGElement>) {
  return (
    <Pictogram {...props}>
      <path d="M12 15C6 15 3 11 4 4c3 4 6 5 11 5ZM36 15c6 0 9-4 8-11-3 4-6 5-11 5Z" />
      <path d="M2 19c4-3 8-3 11-1l-1 6c-5 1-8-1-10-5Zm44 0c-4-3-8-3-11-1l1 6c5 1 8-1 10-5Z" />
      <path d="M24 9c8 0 12 4 12 11 0 6-3 8-3 13H15c0-5-3-7-3-13 0-7 4-11 12-11Z" />
      <rect x="12" y="31" width="24" height="14" rx="7" />
      <g fill="white">
        <circle cx="18" cy="21" r="2.2" />
        <circle cx="30" cy="21" r="2.2" />
        <ellipse cx="19" cy="38" rx="2.2" ry="3" />
        <ellipse cx="29" cy="38" rx="2.2" ry="3" />
      </g>
    </Pictogram>
  );
}
