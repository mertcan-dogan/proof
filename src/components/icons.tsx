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

// Pages and tools
export const Sprout = () => <Line><path d="M12 20v-8M12 13c0-4-3-6-7.500-6 0 4 3 6.500 7.500 6zM12 11c0-4 3-6.500 7.500-6.500C19.500 9 16.500 11 12 11zM7 20h10" /></Line>
export const Compass = () => <Line><circle cx="12" cy="12" r="8.500" /><path d="M15.500 8.500l-2 5-5 2 2-5z" /></Line>
export const Scales = () => <Line><path d="M12 4v16M8 20h8M5 7h14M5 7l-2.500 6h5zM19 7l-2.500 6h5z" /></Line>
export const Flask = () => <Line><path d="M10 4h4M10.500 4v6L5.500 18a1.500 1.500 0 0 0 1.300 2h10.400a1.500 1.500 0 0 0 1.300-2l-5-8V4M8 15h8" /></Line>
export const Swap = () => <Line><path d="M5 9h13l-3.500-3.500M19 15H6l3.500 3.500" /></Line>
export const Envelope = () => <Line><rect x="3.500" y="6" width="17" height="12.500" rx="2" /><path d="M4 7.500l8 6 8-6" /></Line>
export const Wind = () => <Line><path d="M4 9h10a2.500 2.500 0 1 0-2.500-2.500M4 13h14a2.500 2.500 0 1 1-2.500 2.500M4 17h6" /></Line>
export const Timer = () => <Line><circle cx="12" cy="13" r="7.500" /><path d="M12 9v4l2.500 2M10 3h4" /></Line>
export const Ring = () => <Line><circle cx="12" cy="12" r="8.500" /><circle cx="12" cy="12" r="3.500" /><path d="M6 6l3.500 3.500M18 6l-3.500 3.500M6 18l3.500-3.500M18 18l-3.500-3.500" /></Line>
export const Path = () => <Line><path d="M6 20c0-4 12-4 12-8S6 8 6 4" /><circle cx="6" cy="20" r="1" /><circle cx="6" cy="4" r="1" /></Line>
export const Bubble = () => <Line><path d="M5 5h14a1.500 1.500 0 0 1 1.500 1.500v8A1.500 1.500 0 0 1 19 16h-7l-4.500 4v-4H5a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 5 5zM10 9a2 2 0 1 1 2 2v.8M12 13.500v.1" /></Line>
export const Person = () => <Line><circle cx="12" cy="8" r="3.800" /><path d="M4.500 20c.6-4 3.700-6 7.500-6s6.900 2 7.500 6" /></Line>
export const Chart = () => <Line><path d="M4 4v16h16M7.500 15l3.500-4 3 2.500L19 7" /></Line>
export const Medal = () => <Line><circle cx="12" cy="14.500" r="5.500" /><path d="M9 9.500L6.500 4h11L15 9.500M12 12v5M10.500 13l1.500-1" /></Line>
export const Bell = () => <Line><path d="M6 16.500V11a6 6 0 1 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4" /></Line>
export const Rise = () => <Line><path d="M3.500 19.500h4.500V15h4.500v-4.500H17V6h3.500M14 6h3M4 11l5-5M9 9.500V6H5.500" /></Line>
export const Flag = () => <Line><path d="M6 20.500V4M6 5c4-2 7 2 12 0v8.500c-5 2-8-2-12 0" /></Line>
export const Tiles = () => <Line><rect x="4" y="4" width="16" height="16" rx="4.500" /><path d="M9 9h.1M15 9h.1M9 15h.1M15 15h.1" strokeWidth="3" /></Line>
export const Star = () => <Line><path d="M12 4l2.400 5 5.500.7-4 3.800 1 5.500L12 16.300 7.100 19l1-5.500-4-3.800 5.500-.7z" /></Line>
export const Fork = () => <Line><path d="M12 20.500V13M12 13C12 9 6.500 10 6.500 5M12 13c0-4 5.500-3 5.500-8M4 7l2.500-2.500L9 7M15 7l2.500-2.500L20 7" /></Line>
export const Shield = () => <Line><path d="M12 3.500l7.500 2.500v5.500c0 4.500-3 7.500-7.500 9.500-4.500-2-7.500-5-7.500-9.500V6zM9 12l2 2 4-4.500" /></Line>
export const Three = () => <Line><path d="M4 7l1.500 1.500L8 5.500M4 13l1.500 1.500L8 11.500M4 19l1.500 1.500L8 17.500M11.500 7H20M11.500 13H20M11.500 19H20" /></Line>
