import { Bubble, Compass, Face, Moon, Path, Shield, Sprout, Wind } from './icons'
import { TraitIcon } from './TraitIcon'

/** A picture of its own for every journey. */
export function CourseIcon({ id }: { id: string }) {
  switch (id) {
    case 'erteleme': return <TraitIcon id="sabir" />
    case 'ozguven': return <Shield />
    case 'endise': return <Wind />
    case 'odaklanma': return <TraitIcon id="odak" />
    case 'aliskanlik': return <Sprout />
    case 'anlam': return <Compass />
    case 'mukemmel': return <span className="[&>svg]:size-6"><Face mood={4} /></span>
    case 'iliskiler': return <Bubble />
    case 'dinlenme': return <Moon />
    case 'ofke': return <TraitIcon id="cesaret" />
    default: return <Path />
  }
}
