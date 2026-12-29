import { Face } from './icons'

export function Moods({ value, onPick }: { value: number | null; onPick: (mood: number) => void }) {
  return (
    <div>
      <div role="group" aria-label="Ruh hâlim" className="flex gap-2">
        {[1, 2, 3, 4, 5].map((mood) => (
          <button
            key={mood}
            type="button"
            aria-label={`5 üzerinden ${mood}`}
            aria-pressed={value === mood}
            onClick={() => onPick(mood)}
            className={`grid min-h-14 flex-1 place-items-center rounded-xl transition-transform active:scale-90 ${
              value === mood ? 'scale-105 bg-pen text-on-pen' : 'bg-wash text-pen'
            }`}
          >
            <Face mood={mood} />
          </button>
        ))}
      </div>
      <p aria-hidden className="mt-2 flex justify-between text-soft"><span>Kötü</span><span>İyi</span></p>
    </div>
  )
}
