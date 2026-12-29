import type { DayKey } from './dates'

/** Long lines have to be folded, counted in bytes, or some calendars refuse the file. */
function fold(line: string): string {
  const bytes = new TextEncoder()
  let out = ''
  let size = 0
  for (const letter of line) {
    const n = bytes.encode(letter).length
    if (size + n > 73) {
      out += '\r\n '
      size = 1
    }
    out += letter
    size += n
  }
  return out
}

const escape = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')

/**
 * Daily calendar events that ring. The app itself has no way to send a notification.
 * The times carry no zone, so they ring by the clock wherever the phone is.
 */
export function calendarFile(times: { id: string; time: string; title: string }[], start: DayKey, now = new Date()): string {
  const stamp = `${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Proof//Hatirlatici//TR', 'CALSCALE:GREGORIAN']
  for (const { id, time, title } of times) {
    const [h, m] = time.split(':').map(Number) as [number, number]
    const at = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}${String(minutes % 60).padStart(2, '0')}00`
    const from = h * 60 + m
    // Kept inside the day, so the end never lands before the start.
    const to = Math.min(from + 10, 24 * 60 - 1)
    const day = start.replace(/-/g, '')
    lines.push(
      'BEGIN:VEVENT', `UID:proof-${id}@proof.local`, `DTSTAMP:${stamp}`,
      `DTSTART:${day}T${at(from)}`, `DTEND:${day}T${at(to)}`,
      'RRULE:FREQ=DAILY', `SUMMARY:${escape(title)}`, 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${escape(title)}`, 'END:VALARM', 'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}
