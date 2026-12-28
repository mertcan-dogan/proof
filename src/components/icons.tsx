import type { ReactNode } from 'react'

const Line = ({ children, className = 'size-6' }: { children: ReactNode; className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
)

export const Pencil = () => <Line><path d="M4 20l1-4L16.5 4.500a2.100 2.100 0 0 1 3 3L8 19z M14.500 6.500l3 3" /></Line>
export const Calendar = () => <Line><rect x="4" y="5.500" width="16" height="14.500" rx="3" /><path d="M4 10.500h16M8.500 3.500v4M15.500 3.500v4" /></Line>
export const Look = () => <Line><path d="M12 6.500C9.500 4.800 6.500 4.500 3.500 5v13.500c3-.5 6-.2 8.500 1.500 2.500-1.700 5.500-2 8.500-1.500V5c-3-.5-6-.2-8.500 1.500zM12 6.500V20" /></Line>
export const Seal = () => <Line><circle cx="12" cy="12" r="8.500" /><path d="M8.500 12.300l2.500 2.500 4.700-5" /></Line>
export const Sun = () => <Line className="size-5"><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M18.400 5.600L17 7M7 17l-1.400 1.400" /></Line>
export const Moon = () => <Line className="size-5"><path d="M14.500 4a8.500 8.500 0 1 0 6 11.500A7 7 0 0 1 14.500 4z" /></Line>

const mouths = ['M8 16.500c2-2.500 6-2.500 8 0', 'M8.500 16c1.500-1 5.500-1 7 0', 'M8.500 15.300h7', 'M8.500 14.500c1.500 1.500 5.500 1.500 7 0', 'M7.500 13.500c1.500 4.500 7.500 4.500 9 0z']
export const Face = ({ mood }: { mood: number }) => (
  <Line className="size-8">
    <circle cx="12" cy="12" r="9.500" />
    <path d="M9 9.500v.5M15 9.500v.5" strokeWidth="2.200" />
    <path d={mouths[mood - 1]} />
  </Line>
)
