import type { ReactNode } from 'react'

const drawings: Record<string, ReactNode> = {
  cesaret: <path d="M12 20c-4 0-6.500-2.600-6.500-6 0-3 2-4.500 3-7 1.500 1 2 2.500 2 4 1.500-1.500 2.500-4 2-7 3.500 2 6 6 6 10 0 3.400-2.500 6-6.500 6z" />,
  disiplin: <path d="M4 19h16M6 19v-5h4v5M10 14v-4h4v9M14 10V6h4v13" />,
  odak: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r=".6" fill="currentColor" /></>,
  sabir: <path d="M7 4h10M7 20h10M8 4c0 5 8 5 8 8s-8 3-8 8M16 4c0 5-8 5-8 8s8 3 8 8" />,
  sefkat: <path d="M12 19.500S4.500 15 4.500 9.700C4.500 7 6.500 5.200 8.700 5.200c1.500 0 2.600.8 3.300 2 .7-1.200 1.800-2 3.300-2 2.200 0 4.200 1.800 4.200 4.500 0 5.300-7.500 9.800-7.500 9.800z" />,
  merak: <><circle cx="10.500" cy="10.500" r="6" /><path d="M15 15l5 5M9 9.500a1.700 1.700 0 1 1 1.700 1.800v.7" /></>,
  durustluk: <path d="M12 4v16M7 20h10M5 8l7-2 7 2M5 8l-2 5a2.500 2.500 0 0 0 4.500 0zM19 8l-2.500 5a2.500 2.500 0 0 0 4.500 0z" />,
  sukran: <path d="M12 3.500v3M12 17.500v3M3.500 12h3M17.500 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2M12 9.500l.8 1.700 1.700.8-1.700.8-.8 1.700-.8-1.700-1.700-.8 1.700-.8z" />,
  azim: <path d="M19 12a7 7 0 1 1-2.200-5.100M19.500 4v4h-4" />,
  nezaket: <><circle cx="8.500" cy="8.500" r="3" /><circle cx="16" cy="9.500" r="2.500" /><path d="M3 19c.4-3.500 2.500-5.500 5.500-5.500s5.100 2 5.500 5.500M15.500 14.500c2.800-.2 5 1.500 5.500 4.500" /></>,
  sakinlik: <path d="M3.500 10c3-3 5.500-3 8.500 0s5.500 3 8.500 0M3.500 15.500c3-3 5.500-3 8.500 0s5.500 3 8.500 0" />,
  sorumluluk: <path d="M8 12.500l2.500 2.500 5.500-6M5 4.500h14v15H5z" />,
}

export const TraitIcon = ({ id }: { id: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className="size-6" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round">
    {drawings[id]}
  </svg>
)
