import { createContext, useContext } from 'react'

export type PageName =
  | 'habit' | 'habitForm' | 'trait' | 'traits' | 'mission' | 'thought' | 'thoughts' | 'experiment' | 'experiments'
  | 'belief' | 'beliefs' | 'letters' | 'letter' | 'compass' | 'profile' | 'courses' | 'course' | 'hard' | 'breath'
  | 'focus' | 'questions' | 'badges' | 'insights' | 'reminder' | 'widget' | 'dreams' | 'guide' | 'plans' | 'decisions' | 'decision' | 'good' | 'story' | 'year' | 'routine' | 'final' | 'wallpaper' | 'day'
  /** Not a page of its own: leads to the week in the history tab. */
  | 'week'

export interface Page { name: PageName; id?: string }

export interface Nav {
  /** Opens a page on top of what is showing. */
  open: (name: PageName, id?: string) => void
  /** Swaps the page showing for another, so going back skips it. */
  swap: (name: PageName, id?: string) => void
  back: () => void
  /** Closes everything and shows today. */
  today: () => void
}

export const NavContext = createContext<Nav>({ open: () => {}, swap: () => {}, back: () => {}, today: () => {} })
export const useNav = () => useContext(NavContext)
