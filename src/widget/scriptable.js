// Proof widget'ı. Bu kodu Scriptable'da "Proof" adlı bir betiğe yapıştır.
// Bilgiler yalnızca bu telefonda durur, hiçbir yere gönderilmez.

const files = FileManager.local()
const place = files.joinPath(files.documentsDirectory(), 'proof-widget.json')

const read = (text) => {
  for (const open of [(t) => t, decodeURIComponent]) {
    try {
      const found = JSON.parse(open(text))
      if (found && found.v === 1) return found
    } catch (e) { /* The next way of reading it is tried. */ }
  }
  return null
}

const sent = args.queryParameters && args.queryParameters.d ? read(args.queryParameters.d) : null
if (sent) files.writeString(place, JSON.stringify(sent))
const kept = sent || (files.fileExists(place) ? read(files.readString(place)) : null)

// The same days as Proof: London time, a day ends at 3, the evening starts at 17.
const clock = (date) => {
  const p = {}
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23',
  }).formatToParts(date)
  for (const { type, value } of parts) p[type] = Number(value)
  const day = Date.UTC(p.year, p.month - 1, p.day) / 86400000 - (p.hour < 3 ? 1 : 0)
  return { day, hour: p.hour, evening: p.hour >= 17 || p.hour < 3 }
}
const dayNumber = (key) => Date.parse(key + 'T00:00:00Z') / 86400000

const now = new Date()
const { day: today, evening } = clock(now)

// The watch's numbers. Proof hands them over, and a shortcut can bring newer ones by itself, without Proof being opened.
const healthPlace = files.joinPath(files.documentsDirectory(), 'proof-health.json')
const keyOf = (day) => new Date(day * 86400000).toISOString().slice(0, 10)
const upper = (text) => text.trim().toLocaleUpperCase('tr')

/** These read what the phone wrote in the same way as Proof does. */
const readNumber = (text) => {
  if (/^\s*[-−]/.test(text)) return null
  const match = /\d[\d.,\s\u00a0\u202f]*/.exec(text)
  const found = match && match[0].replace(/[\s\u00a0\u202f]/g, '').replace(/[.,]$/, '')
  if (!found) return null
  const n = Number(/^\d{1,3}([.,]\d{3})+$/.test(found) ? found.replace(/[.,]/g, '') : found.replace(/[.,](?=.*[.,])/g, '').replace(',', '.'))
  return Number.isFinite(n) ? n : null
}
const readLength = (text) => {
  const c = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(text.trim())
  if (c) return Number(c[1] || 0) * 60 + Number(c[2]) + Number(c[3]) / 60
  const of = (unit) => {
    const m = new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*(?:${unit})`, 'i').exec(text)
    return m ? Number(m[1].replace(',', '.')) : null
  }
  const h = of('h|sa'), m = of('m|dk|dak'), s = of('s(?!a)|sn')
  return h === null && m === null && s === null ? null : (h || 0) * 60 + (m || 0) + (s || 0) / 60
}
const months = [['jan', 'oca'], ['feb', 'şub'], ['mar'], ['apr', 'nis'], ['may'], ['jun', 'haz'], ['jul', 'tem'], ['aug', 'ağu'], ['sep', 'eyl'], ['oct', 'eki'], ['nov', 'kas'], ['dec', 'ara']]
const readMoment = (text) => {
  const t = text.replace(/[\u00a0\u202f]/g, ' ').toLocaleLowerCase('en')
  let y, m, d
  let found = /(\d{4})-(\d{2})-(\d{2})/.exec(t)
  if (found) [, y, m, d] = found
  else if ((found = /(\d{1,2})[/.](\d{1,2})[/.](\d{4})/.exec(t))) [, d, m, y] = found
  else {
    let name
    if ((found = /(\d{1,2})\.? ([a-zçğıöşü]{3,})\.?,? (\d{4})/.exec(t))) [, d, name, y] = found
    else if ((found = /([a-zçğıöşü]{3,})\.? (\d{1,2}),? (\d{4})/.exec(t))) [, name, d, y] = found
    else return null
    m = months.findIndex((names) => names.some((n) => name.startsWith(n))) + 1
  }
  const start = Date.UTC(Number(y), Number(m) - 1, Number(d))
  // A day that does not exist would have rolled over into another.
  if (new Date(start).getUTCDate() !== Number(d) || new Date(start).getUTCMonth() !== Number(m) - 1) return null
  const c = /(\d{1,2})[:.](\d{2})(?:[:.]\d{2})?\s*(am|pm)?/.exec(t.slice(found.index + found[0].length))
  let hour = c ? Number(c[1]) : 0
  if (c && c[3]) hour = (hour % 12) + (c[3] === 'pm' ? 12 : 0)
  return { day: start / 86400000, at: start / 60000 + hour * 60 + (c ? Number(c[2]) : 0) }
}
/** Minutes asleep, by the day of waking. */
const readNights = (sleeps) => {
  const out = {}
  const first = Math.min(...sleeps.map((p) => p.from))
  const dayAt = (at) => Math.floor(at / 1440)
  let night = null, cut = null
  const close = () => {
    if (!night) return
    if (night.from === first && night.from % 1440 < 60) cut = dayAt(night.to)
    if (dayAt(night.to) !== cut) out[dayAt(night.to)] = (out[dayAt(night.to)] || 0) + night.minutes
  }
  for (const p of sleeps.slice().sort((a, b) => a.from - b.from)) {
    if (!night || p.from - night.to > 180) {
      close()
      night = { from: p.from, to: p.to, minutes: p.to - p.from }
    } else if (p.to > night.to) {
      night.minutes += p.to - Math.max(p.from, night.to)
      night.to = p.to
    }
  }
  close()
  return out
}
/** What the shortcut's text says, by day and then by number. */
const readShortcut = (text, metrics) => {
  const named = metrics.filter((m) => m.id !== 'sleep')
  const sleepNames = ['UYKU', 'UYKU SÜRESİ', 'UYKU GÜNÜ']
  const headings = new Set(sleepNames)
  for (const m of named) headings.add(m.h).add(`${m.h} GÜNÜ`)
  const found = {}
  let part = null
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim(), name = upper(line).replace(/:$/, '')
    if (headings.has(name)) found[(part = name)] = []
    else if (line && part) {
      if (part === 'UYKU' || (part.endsWith(' GÜNÜ') ? readMoment(line) : /\d/.test(line))) found[part].push(line)
      else part = null
    }
  }
  const of = (name) => found[name] || []
  const days = {}
  const put = (day, id, value) => {
    if (day > today + 1 || !(value >= 0 && value <= 1e7)) return
    const key = keyOf(day)
    days[key] = { ...days[key], [id]: value }
  }
  for (const m of named) {
    const values = of(m.h), when = of(`${m.h} GÜNÜ`)
    if (values.length !== when.length) continue
    values.map((raw, i) => ({ value: readNumber(raw), ...readMoment(when[i]) })).filter((x) => x.value !== null && x.at !== undefined)
      .sort((a, b) => a.at - b.at).forEach((x) => put(x.day, m.id, x.value))
  }
  const [stages, lengths, starts] = sleepNames.map(of)
  if (metrics.some((m) => m.id === 'sleep') && stages.length === lengths.length && stages.length === starts.length) {
    const sleeps = stages.map((stage, i) => ({ stage, from: (readMoment(starts[i]) || {}).at, minutes: readLength(lengths[i]) }))
      .filter((p) => p.from !== undefined && p.minutes !== null && !/awake|in bed|uyanık|yatakta/i.test(p.stage)).map((p) => ({ from: p.from, to: p.from + p.minutes }))
    const nights = readNights(sleeps)
    for (const day of Object.keys(nights)) put(Number(day), 'sleep', Math.round(nights[day]))
  }
  return days
}

const loadHealth = () => {
  try {
    const found = files.fileExists(healthPlace) ? JSON.parse(files.readString(healthPlace)) : null
    if (found && found.v === 1 && found.days) return found
  } catch (e) { /* Begun again. */ }
  return { v: 1, at: 0, days: {} }
}
const health = loadHealth()
const saveHealth = () => {
  // A month is more than the widget ever shows.
  for (const key of Object.keys(health.days)) if (dayNumber(key) < today - 30) delete health.days[key]
  files.writeString(healthPlace, JSON.stringify(health))
}
const metrics = kept && kept.health && Array.isArray(kept.health.m) ? kept.health.m : null

if (sent && !metrics) {
  // Kept off the widget in Proof: nothing of them stays here either.
  if (files.fileExists(healthPlace)) files.remove(healthPlace)
} else if (sent) {
  // Whichever was read last is right. What only one of them knows is kept.
  const newer = sent.health.s >= health.at
  for (let day = dayNumber(sent.day) - 7; day <= dayNumber(sent.day); day++) {
    const key = keyOf(day), theirs = sent.health.r[key] || {}, mine = { ...health.days[key] }
    if (newer) for (const m of metrics) delete mine[m.id]
    health.days[key] = newer ? { ...mine, ...theirs } : { ...theirs, ...mine }
  }
  if (newer) health.at = sent.health.s
  saveHealth()
}

/** Text from the shortcut. Null when the script was started in some other way. */
const handed = [args.shortcutParameter, args.plainTexts]
  // Newer versions of Scriptable hand over a list of texts.
  .map((value) => typeof value === 'string' ? value : Array.isArray(value) ? value.filter((t) => typeof t === 'string').join('\n') : null)
const given = config.runsInWidget || sent ? null
  : handed[0] || handed[1] || (config.runsWithSiri || typeof handed[0] === 'string' ? '' : null)
let answer = ''
if (given !== null) {
  const days = metrics ? readShortcut(given, metrics) : {}
  const keys = Object.keys(days).sort()
  for (const id of ['steps', 'sleep']) {
    // Where the look back begins, only part of a day or a night may come.
    const first = keys.find((key) => days[key][id] !== undefined)
    for (const key of keys) {
      const before = health.days[key] && health.days[key][id]
      if (before !== undefined && days[key][id] !== undefined && dayNumber(key) <= dayNumber(first) + 1) days[key][id] = Math.max(before, days[key][id])
    }
  }
  for (const key of keys) health.days[key] = { ...health.days[key], ...days[key] }
  if (keys.length) {
    health.at = now.getTime()
    saveHealth()
  }
  answer = !metrics ? 'Önce Proof’ta “Widget’ı güncelle”ye dokun.'
    : keys.length ? `Widget’a ${keys.length} günün sayıları geldi.` : 'Kısayoldan sayı gelmedi.'
}

const inTurkish = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 })
const showNumber = (m, value) => {
  if (m.id !== 'sleep') return `${inTurkish.format(value >= 100 ? Math.round(value) : value)}${m.u ? ` ${m.u}` : ''}`
  const all = Math.round(value), h = Math.floor(all / 60)
  return [h > 0 && `${h} sa`, (all % 60 > 0 || h === 0) && `${all % 60} dk`].filter(Boolean).join(' ')
}
/** The newest day that is known, with the week that led to it. */
const newestWatch = () => {
  const has = (key, m) => health.days[key] && health.days[key][m.id] !== undefined
  const last = Object.keys(health.days).sort().reverse().find((key) => dayNumber(key) <= today && metrics.some((m) => has(key, m)))
  if (!last) return null
  const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  return {
    day: last, at: time.format(new Date(health.at)).replace(':', '.'),
    items: metrics.filter((m) => has(last, m)).slice(0, 3).map((m) => {
      const value = health.days[last][m.id]
      const week = [6, 5, 4, 3, 2, 1, 0].map((back) => {
        const key = keyOf(dayNumber(last) - back)
        return has(key, m) ? health.days[key][m.id] : null
      })
      const known = week.filter((v) => v !== null), low = Math.min(...known), high = Math.max(...known)
      const item = { n: m.n, t: showNumber(m, value).slice(0, 40), w: week.map((v) => (v === null ? null : high > low ? (v - low) / (high - low) : 0.5)) }
      if (m.g && !m.most) item.p = Math.min(1, value / m.g)
      if (m.g && (m.most ? value <= m.g : value >= m.g)) item.ok = true
      return item
    }),
  }
}

/** What is known about a day: its step, and whether it has been closed. */
const stepOn = (day) => {
  if (kept && dayNumber(kept.day) === day) return { action: kept.action, sealed: kept.sealed, written: kept.written }
  // Chosen the evening before.
  if (kept && kept.next && dayNumber(kept.next.day) === day) return { action: kept.next.action, planned: true }
  return { action: '' }
}
/** A new goal may begin tomorrow, with its own days and its own seals. */
const goalOn = (day) => (kept.next && kept.next.start && day >= dayNumber(kept.next.day)
  ? { start: kept.next.start, who: kept.next.who || '', count: 0 }
  : kept)

const say = () => {
  if (!kept) return { count: 0, sealed: false, day: '', who: '', label: 'Hoş geldin', short: 'Hoş geldin', main: 'Proof’ta “Widget’ı güncelle”ye dokun' }
  const { count, who, start } = goalOn(today)
  const { action, sealed, written } = stepOn(today)
  const number = today - dayNumber(start) + 1
  const day = number < 1 ? 'Yakında' : number > 28 ? 'Tamamlandı' : `${number}. gün`
  const base = { count, who, day, sealed: false }
  if (sealed) {
    const label = count > 0 && count % 28 === 0 ? 'Sayfan doldu: 28 mühür'
      : count > 0 && count % 7 === 0 ? `Bir sıra daha doldu: ${count} mühür`
        : count > 1 ? `Bugün ${count}. mührünü bastın` : 'Bugün ilk mührünü bastın'
    return { ...base, sealed: true, label, short: 'Mühürlendi', main: action || 'Bir adım attın' }
  }
  if (written) return { ...base, label: 'Bugünü yazdın', short: 'Bugünü yazdın', main: 'Yarın yeni bir sayfa' }
  if (action) return { ...base, label: evening ? 'Mühür vakti' : 'Bugünkü adımın', short: evening ? 'Mühür vakti' : 'Bugünkü adımın', main: action }
  // Nothing chosen yet: who they are becoming comes before what to do.
  const time = evening ? 'Akşam' : 'Sabah'
  return {
    ...base, label: who || time, short: time,
    main: number < 1 ? 'İlk günün yaklaşıyor' : number > 28 ? '28 günün tamamlandı' : evening ? 'Bugün nasıl geçti?' : 'Bugünkü küçük adımın ne?',
  }
}
const s = say()

/** What the widget's Parameter asks for: a design, a colour, or both. Typed on any keyboard, with or without Turkish letters. */
const asked = String(args.widgetParameter || '').replace(/[İIıâğüşöçÂĞÜŞÖÇ]/g, (c) => 'iiiagusocAGUSOC'['İIıâğüşöçÂĞÜŞÖÇ'.indexOf(c)]).toLowerCase().split(/[^a-z]+/)
const wants = (names) => names.find((name) => asked.some((word) => word.startsWith(name)))
const design = wants(['pano', 'manzara', 'takvim', 'soz', 'halka', 'aliskanlik', 'gun', 'saat', 'saglik'])

/** The watch's numbers, while they are from today or yesterday. A widget of their own shows older ones too, with their age. */
const onlyWatch = design === 'saat' || design === 'saglik'
const watch = metrics ? newestWatch() : kept && kept.watch && Array.isArray(kept.watch.items) && kept.watch.items.length ? kept.watch : null
const ago = watch ? today - dayNumber(watch.day) : 0
const fresh = watch && ago >= 0 && ago < 2 ? watch : null
const whenSaid = !watch ? '' : ago <= 0 ? `bugün ${watch.at}` : ago === 1 ? 'dün' : `${ago} gün önce`
// A full page stays until the next seal begins a new one.
const filled = s.count ? ((s.count - 1) % 28) + 1 : 0
/** Today's own seal, or the one that is waiting. */
const which = s.sealed ? Math.max(0, s.count - 1) : s.count

const white = (alpha = 1) => new Color('#ffffff', alpha)
/** One ink for each row of seven, as in Proof. */
const inks = ['#2c4c86', '#a83526', '#276650', '#74397a'].map((c) => new Color(c))
const both = (light, dark) => Color.dynamic(new Color(light), new Color(dark))
/** In dark mode every day is on the same charcoal, where light, grey, blue and clay do the talking. */
const charcoal = ['#3c3c3c', '#242424']
/** In light mode: calm blue by day, night blue in the evening. A sealed day takes the ink of its seal. */
const colour = {
  komur: charcoal, gece: ['#26345f', '#0f1732'], orman: ['#2f7257', '#1b4534'], kil: ['#a84a36', '#73291d'], mor: ['#7d4585', '#4d2552'],
}[wants(['komur', 'gece', 'orman', 'kil', 'mor'])]
const grounds = colour ? colour.map((c) => new Color(c)) : (s.sealed
  ? [['#3d66ae', '#2c4c86'], ['#c04a38', '#a03224'], ['#35805f', '#246049'], ['#8c4a92', '#6b3471']][Math.floor(which / 7) % 4]
  : evening ? ['#2b3760', '#1b2340'] : ['#4a6fae', '#35578f']).map((c, i) => both(c, charcoal[i]))
/** Small words beside the ones that matter. */
const soft = colour ? white(0.8) : Color.dynamic(white(0.82), white(0.64))
/** The line that says what the big words are. On a sealed day it is clay in the dark. */
const named = s.sealed && !colour ? Color.dynamic(white(0.82), new Color('#e39272')) : soft
/** Bars, dots and trends. They are drawn in white and tinted afterwards, so they follow the phone when it turns dark. */
const marks = colour ? new Color(colour === charcoal ? '#64a7f8' : '#ffffff') : both('#ffffff', '#64a7f8')

/** Proof's seven pictures on a square of 64. f: filled, s: a line, v: a line in the seal's colour, n: filled with no edge. */
const pictures = [
  'f25.5,32 25.9,34.1 26.9,36 28.4,37.4 30.4,38.3 32.5,38.5 34.6,38 36.4,36.8 37.7,35.1 38.4,33.1 38.4,30.9 37.7,28.9 36.4,27.2 34.6,26 32.5,25.5 30.4,25.7 28.4,26.6 26.9,28 25.9,29.9 25.5,32|s42.4,32 45,32|s39.4,39.4 41.2,41.2|s32,42.4 32,45|s24.6,39.4 22.8,41.2|s21.6,32 19,32|s24.6,24.6 22.8,22.8|s32,21.6 32,19|s39.4,24.6 41.2,22.8',
  'f21,43 20.8,40.8 20.8,38.6 20.9,36.5 21.2,34.3 21.8,32.2 22.6,30.1 23.6,28.2 24.9,26.5 26.5,24.9 28.2,23.6 30.1,22.5 32.1,21.6 34.2,20.9 36.3,20.4 38.4,20.1 40.6,20 42.8,19.9 45,20 45.1,22.2 45,24.4 44.8,26.5 44.4,28.7 43.9,30.8 43.1,32.9 42.1,34.8 40.9,36.6 39.4,38.2 37.7,39.6 35.9,40.8 33.9,41.7 31.8,42.4 29.7,42.9 27.5,43.2 25.4,43.3 23.2,43.2 21,43|v18,46 35,29|s18,46 22,42',
  's17,27 18.4,25.4 20.1,24.1 21.9,23 24,22.5 26.1,22.7 28,23.5 29.8,24.7 31.3,26.2 32.7,27.8 34.2,29.3 36,30.5 37.9,31.3 40,31.5 42.1,31 43.9,29.9 45.6,28.6 47,27|s17,37 18.4,35.4 20.1,34.1 21.9,33 24,32.5 26.1,32.7 28,33.5 29.8,34.7 31.3,36.2 32.7,37.8 34.2,39.3 36,40.5 37.9,41.3 40,41.5 42.1,41 43.9,39.9 45.6,38.6 47,37',
  'f23,19 25,19.9 27,20.7 29.1,21 31,20.1 32.5,19.6 34.2,20.8 36.3,20.9 38.4,20.2 40.3,19.2 41.3,20.4 41.5,22.6 41.6,24.8 41.4,26.9 41,29 40.2,31 39,32.9 37.4,34.4 35.5,35.4 33.4,35.9 31.3,36 29.1,35.6 27.2,34.7 25.5,33.4 24.2,31.7 23.3,29.7 22.7,27.6 22.4,25.5 22.4,23.3 22.6,21.1 23,19|s32,36 32,38.2 32,40.4 32,42.6 32,44.8 32,47|s32,46 29.9,45.8 28,45.2 26.2,44.2 24.8,42.7 23.7,40.9 23,39|s32,46 34.1,45.8 36,45.2 37.8,44.2 39.2,42.7 40.3,40.9 41,39',
  'f15,43 27,23 34,34 38,28 49,43|n39,21 39.7,22.9 41.5,24 43.5,23.6 44.8,22 44.8,20 43.5,18.4 41.5,18 39.7,19.1 39,21',
  'f38,18 35.9,17.4 33.8,17.1 31.6,17.1 29.4,17.4 27.4,18 25.4,18.9 23.6,20.1 21.9,21.6 20.5,23.3 19.4,25.1 18.5,27.1 18,29.2 17.7,31.4 17.8,33.5 18.2,35.7 18.8,37.7 19.8,39.7 21.1,41.5 22.5,43.1 24.2,44.4 26.1,45.5 28.1,46.3 30.3,46.8 32.4,47 34.6,46.9 36.7,46.5 38.8,45.8 40.7,44.7 42.4,43.5 44,41.9 45.3,40.2 45.2,39 43.1,38.7 41,37.9 39.1,36.9 37.4,35.5 36.1,33.8 35,31.9 34.3,29.9 34,27.7 34,25.5 34.5,23.4 35.3,21.4 36.5,19.6 38,18',
  'f32,17 36.6,26.6 47,28 39.4,35.3 41.3,45.8 32,40.7 22.7,45.8 24.6,35.3 17,28 27.4,26.6',
].map((all) => all.split('|').map((part) => ({
  kind: part[0], points: part.slice(1).split(' ').map((p) => p.split(',').map(Number)),
})))

const drawSeal = (c, x, y, size, number, pressed, /** Its own ink, for a seal pressed on paper. */ body) => {
  const k = size / 64
  const at = ([a, b]) => new Point(x + a * k, y + b * k)
  const round = (a, b, r) => new Rect(x + (a - r) * k, y + (b - r) * k, 2 * r * k, 2 * r * k)
  const row = Math.floor(number / 7) % 4
  const outline = new Path()
  if (row === 0) {
    for (let i = 0; i < 14; i++) outline.addEllipse(round(32 + Math.cos((i / 14) * Math.PI * 2) * 25, 32 + Math.sin((i / 14) * Math.PI * 2) * 25, 5.6))
    outline.addEllipse(round(32, 32, 26))
  } else if (row === 1) outline.addEllipse(round(32, 32, 30))
  else if (row === 2) {
    outline.addLines([[21.5, 2], [42.5, 2], [62, 21.5], [62, 42.5], [42.5, 62], [21.5, 62], [2, 42.5], [2, 21.5]].map(at))
    outline.closeSubpath()
  } else outline.addRoundedRect(new Rect(x + 4 * k, y + 4 * k, 56 * k, 56 * k), 16 * k, 16 * k)
  c.addPath(outline)
  c.setFillColor(body || white(pressed ? 1 : 0.16))
  c.fillPath()

  const ink = body ? white() : pressed ? inks[row] : white(0.9)
  c.setStrokeColor(pressed ? ink : white(0.3))
  c.setLineWidth(1.2 * k)
  c.strokeEllipse(round(32, 32, 22.5))
  for (const { kind, points } of pictures[number % 7]) {
    // The vein of the leaf is cut out of it, so an unpressed seal goes without.
    if (kind === 'v' && !pressed) continue
    const color = kind === 'v' ? body || white() : ink
    const path = () => {
      const p = new Path()
      p.addLines(points.map(at))
      if (kind === 'f' || kind === 'n') p.closeSubpath()
      return p
    }
    if (kind === 'f' || kind === 'n') {
      c.addPath(path())
      c.setFillColor(color)
      c.fillPath()
    }
    // Soft edges would show double on a see-through colour, so only lines get them there.
    if (kind === 'n' || (kind === 'f' && !pressed)) continue
    c.addPath(path())
    c.setStrokeColor(color)
    c.setLineWidth(2.8 * k)
    c.strokePath()
    if (kind === 's') {
      c.setFillColor(color)
      for (const [a, b] of [points[0], points[points.length - 1]]) c.fillEllipse(round(a, b, 1.4))
    }
  }
}
const addDrawing = (to, width, height, paint) => {
  const c = new DrawContext()
  c.size = new Size(width, height)
  c.opaque = false
  c.respectScreenScale = true
  paint(c)
  const picture = to.addImage(c.getImage())
  picture.imageSize = new Size(width, height)
  return picture
}
const addMarks = (to, width, height, paint) => {
  addDrawing(to, width, height, paint).tintColor = marks
}
const addSeal = (to, size) => addDrawing(to, size, size, (c) => drawSeal(c, 0, 0, size, which, s.sealed))

/** The 28 places as two lines of dots, with a breath after each seven. */
const addDots = (to, size) => {
  const gap = size * 0.45
  const left = (i) => (i % 14) * (size + gap) + (i % 14 > 6 ? gap * 2 : 0)
  addMarks(to, left(13) + size, size * 2 + gap * 1.4, (c) => {
    for (let i = 0; i < 28; i++) {
      c.setFillColor(white(i < filled ? 1 : 0.22))
      c.fillEllipse(new Rect(left(i), i < 14 ? 0 : size + gap * 1.4, size, size))
    }
  })
}
/** The same page as in Proof: every seal with its own picture. */
const addPage = (to, size, across, down) => addDrawing(to, 7 * size + 6 * across, 4 * size + 3 * down, (c) => {
  for (let i = 0; i < 28; i++) {
    const x = (i % 7) * (size + across)
    const y = Math.floor(i / 7) * (size + down)
    if (i < filled) drawSeal(c, x, y, size, i, true)
    else {
      c.setFillColor(white(0.14))
      c.fillEllipse(new Rect(x + size * 0.12, y + size * 0.12, size * 0.76, size * 0.76))
    }
  }
})

/** The words that matter are set like the pages of the notebook. */
const book = (size) => new Font('Georgia-Bold', size)
const addText = (to, text, font, color, lines = 1) => {
  const t = to.addText(text)
  t.font = font
  t.textColor = color
  t.lineLimit = lines
  t.minimumScaleFactor = 0.7
  return t
}
const counted = s.count ? `${s.count} mühür` : 'İlk mührün'
// Widgets grow with the phone. These are the widths iOS gives them, without the margins.
const screen = Device.screenSize().width
// Up to the iPhone mini there is less height as well.
const narrow = screen < 390
const wide = (screen < 375 ? 292 : screen < 390 ? 321 : screen < 402 ? 338 : screen < 414 ? 345 : 360) - 32

/** One line of its own, held to the left. */
const addLine = (to, text, font, color, lines = 1) => {
  const row = to.addStack()
  const t = addText(row, text, font, color, lines)
  row.addSpacer()
  return t
}
const addBar = (to, width, part) => addMarks(to, width, 4, (c) => {
  const piece = (w, color) => {
    const p = new Path()
    p.addRoundedRect(new Rect(0, 0, w, 4), 2, 2)
    c.addPath(p)
    c.setFillColor(color)
    c.fillPath()
  }
  piece(width, white(0.22))
  if (part > 0) piece(Math.max(4, width * part), white())
})
/** The last seven days as one quiet line, the newest marked. Days without a number are passed over. */
const addTrend = (to, width, height, week) => addMarks(to, width, height, (c) => {
  const points = (week || []).map((v, i) => (v === null ? null : new Point(4 + (i / 6) * (width - 8), height - 4 - v * (height - 8)))).filter(Boolean)
  if (points.length > 1) {
    const p = new Path()
    p.addLines(points)
    c.addPath(p)
    c.setStrokeColor(white(0.6))
    c.setLineWidth(1.8)
    c.strokePath()
  }
  points.forEach((q, i) => {
    const size = i === points.length - 1 ? 3.4 : 1.6
    c.setFillColor(white(i === points.length - 1 ? 1 : 0.6))
    c.fillEllipse(new Rect(q.x - size, q.y - size, 2 * size, 2 * size))
  })
})
/** The numbers side by side, each with its name, and its trend or how much of its target is there. */
const addNumbers = (to, items, width, { size, trend, plain }) => {
  const gap = 12
  const each = Math.floor((width - gap * (items.length - 1)) / items.length)
  const bars = !plain && items.some((m) => m.p !== undefined)
  const row = to.addStack()
  row.topAlignContent()
  items.forEach((m, i) => {
    if (i) row.addSpacer(gap)
    const one = row.addStack()
    one.layoutVertically()
    one.size = new Size(each, 0)
    addLine(one, m.n, Font.systemFont(11), soft)
    one.addSpacer(1)
    addLine(one, m.t, book(size), white())
    if (trend) {
      one.addSpacer(3)
      addTrend(one, each, trend, m.w)
    }
    if (bars) {
      one.addSpacer(4)
      if (m.p === undefined) one.addSpacer(4)
      else addBar(one, each, m.p)
    }
  })
}
const addHeading = (to) => {
  const row = to.addStack()
  addText(row, 'Saatinden', Font.mediumSystemFont(12), soft)
  row.addSpacer()
  addText(row, whenSaid, Font.systemFont(12), soft)
}

/** Only the watch, for a widget whose Parameter says "saat". */
const buildWatch = (w, family) => {
  if (!watch) {
    addText(w, 'Proof’ta saatinin sayılarını getir, sonra “Widget’ı güncelle”ye dokun', family.startsWith('accessory') ? Font.systemFont(12) : book(14), white(), 5)
    return
  }
  const [first, ...rest] = watch.items
  if (family === 'accessoryInline') addText(w, `${first.n} ${first.t}`, Font.systemFont(15), white())
  else if (family === 'accessoryCircular') {
    w.addAccessoryWidgetBackground = true
    addText(w, first.t, Font.boldSystemFont(15), white()).centerAlignText()
    addText(w, first.n, Font.systemFont(9), white()).centerAlignText()
  } else if (family === 'accessoryRectangular') {
    for (const m of watch.items) {
      const row = w.addStack()
      addText(row, m.n, Font.systemFont(13), white(0.8))
      row.addSpacer()
      addText(row, m.t, Font.semiboldSystemFont(13), white())
    }
  } else if (family === 'small') {
    addLine(w, `${first.n}, ${whenSaid}`, Font.mediumSystemFont(11), soft)
    w.addSpacer(1)
    addLine(w, first.t, book(narrow ? 24 : 28), white())
    w.addSpacer(3)
    addTrend(w, narrow ? 109 : 118, narrow ? 18 : 26, first.w)
    w.addSpacer()
    rest.forEach((m, i) => {
      if (i) w.addSpacer(3)
      const row = w.addStack()
      addText(row, m.n, Font.systemFont(12), soft)
      row.addSpacer(6)
      row.addSpacer()
      addText(row, m.t, Font.semiboldSystemFont(12), white())
    })
  } else {
    addHeading(w)
    w.addSpacer()
    addNumbers(w, watch.items, wide, { size: narrow ? 16 : watch.items.length > 2 ? 18 : 24, trend: narrow ? 26 : 36 })
    w.addSpacer()
  }
}

/** The size of each widget on this phone, with its margins. */
const sizes = screen < 375 ? { small: [141, 141], medium: [292, 141], large: [292, 311], tall: [292, 470] }
  : screen < 390 ? { small: [148, 148], medium: [321, 148], large: [321, 324], tall: [321, 492] }
    : screen < 402 ? { small: [158, 158], medium: [338, 158], large: [338, 354], tall: [338, 546] }
      : screen < 414 ? { small: [162, 162], medium: [345, 162], large: [345, 360], tall: [345, 556] }
      : { small: [170, 170], medium: [364, 170], large: [364, 382], tall: [364, 590] }
// The full page holds what the large one does, with more room for it.
// Phones do not agree on its name, so it is whichever size has none of the names known here.
const known = /^(small|medium|large|accessory.*)$/
const tall = !!config.runsInWidget && !known.test(String(config.widgetFamily))
if (tall) sizes.large = sizes.tall
const inside = (family) => ({ width: sizes[family][0] - 32, height: sizes[family][1] - 32 })
const number = today - (kept ? dayNumber(goalOn(today).start) : today) + 1
const left = number < 1 ? 'Yakında' : number > 28 ? 'Tamamlandı' : number === 28 ? 'Son gün' : `${28 - number} gün kaldı`

const ring = (c, x, y, radius, thick, from, part, color) => {
  const p = new Path()
  const steps = Math.max(2, Math.ceil(part * 72))
  const at = (i) => {
    const a = (from + (part * i) / steps) * Math.PI * 2 - Math.PI / 2
    return new Point(x + Math.cos(a) * radius, y + Math.sin(a) * radius)
  }
  p.addLines(Array.from({ length: steps + 1 }, (_, i) => at(i)))
  c.addPath(p)
  c.setStrokeColor(color)
  c.setLineWidth(thick)
  c.strokePath()
  return [at(0), at(steps)]
}

/** A piece for each of the 28 days, with the day in the middle. */
const drawDays = (c, size) => {
  const thick = Math.max(4, size * 0.075)
  for (let i = 0; i < 28; i++) ring(c, size / 2, size / 2, size / 2 - thick, thick, i / 28 + 0.005, 1 / 28 - 0.01, white(i < number ? 1 : 0.24))
  const letters = size * 0.36
  c.setFont(Font.boldRoundedSystemFont(letters))
  c.setTextColor(white())
  c.setTextAlignedCenter()
  c.drawTextInRect(number < 1 ? '–' : number > 28 ? '28' : String(number), new Rect(0, size / 2 - letters * 0.6, size, letters * 1.3))
}

const lines = [
  'Her gün yeniden doğar, dünü sormadan.', 'Büyümenin sesi çıkmaz.', 'Çekilen dalga geri gelir.', 'Toprağın altında geçen zaman da sayılır.',
  'Dağa bakarak değil, yürüyerek çıkılır.', 'Yarımken de aydınlatır.', 'Karanlık yıldızı söndürmez, gösterir.',
  'Bulutlu günde de oradadır.', 'Rüzgârda eğilmek kırılmak değildir.', 'Kıyıya şeklini tek bir dalga vermez.', 'Açacağı günü takvimden öğrenmez.',
  'Zirve görünmese de adım yerini bulur.', 'Her gece biraz değişir, yine de aydır.', 'Yön bulmak için ona varmak gerekmez.',
  'Batmak bitmek değildir.', 'Düşen yaprak toprağı besler.', 'Dalga durmaz, ama üstünde durmak öğrenilir.', 'Her bahar aynı soğandan yeni bir çiçek çıkar.',
  'Mola vermek inmek değildir.', 'Görünmediği gece de yolundadır.', 'Uzaktan küçük görünür, yakından kocamandır.',
  'Günü aydınlatan şey acele etmez.', 'Koca ağaç tek tek yapraklardan olur.', 'Küçük dalgalar da denizdir.', 'Bir çiçek açınca bahçe değişir.',
  'Yolun uzunluğu geriye bakınca görünür.', 'Dolunay bir gecede olmaz.', 'Bu göğü tek tek sen aydınlattın.',
]

const past = String((kept && kept.past) || '')
const sealedOn = (day) => (day === dayNumber(kept.day) ? kept.sealed : past[past.length - (dayNumber(kept.day) - day)] === '1')

/** The sealed days of the last weeks, one column for each week. Days not sealed are simply places. */
const drawWeeks = (c, weeks, cell, gap) => {
  // 1 January 1970 was a Thursday.
  const row = (((today + 3) % 7) + 7) % 7
  let found = 0
  for (let back = 0; back < weeks * 7 - 6 + row; back++) {
    const day = today - back
    const place = (weeks - 1) * 7 + row - back
    const box = new Rect(Math.floor(place / 7) * (cell + gap), (place % 7) * (cell + gap), cell, cell)
    const p = new Path()
    p.addRoundedRect(box, cell * 0.28, cell * 0.28)
    c.addPath(p)
    const on = sealedOn(day)
    if (on) found++
    c.setFillColor(white(on ? 1 : back ? 0.17 : 0.42))
    c.fillPath()
  }
  return found
}

/** The same hills as on Proof's evening page and wallpaper, with the sky of the hour. */
const skyNow = () => {
  const { hour } = clock(now)
  return hour < 3 || hour >= 20 ? { sky: ['#0c132b', '#1d2a52', '#3f538c'], hills: ['#263459', '#1c2744', '#121a2e'], ink: '#ffffff', late: true }
    : hour < 8 ? { sky: ['#66769f', '#dba39c', '#fbdcae'], hills: ['#cfb3ae', '#b4bfa8', '#97b19a'], ink: '#1f1c33' }
      : hour < 17 ? { sky: ['#8ab4de', '#cfe2f2', '#f8edd3'], hills: ['#c4ddcc', '#a6ccb4', '#8abb9d'], ink: '#1f2d47' }
        : { sky: ['#2f3566', '#8c4f7c', '#eda176'], hills: ['#6c5f86', '#465a78', '#2c4159'], ink: '#ffffff', late: true }
}
const mix = (colours, at) => {
  const place = Math.min(colours.length - 1.0001, at * (colours.length - 1))
  const [a, b] = [colours[Math.floor(place)], colours[Math.floor(place) + 1]].map((h) => parseInt(h.slice(1), 16))
  const part = place % 1
  const one = (shift) => Math.round(((a >> shift) & 255) * (1 - part) + ((b >> shift) & 255) * part)
  return new Color(`#${((1 << 24) | (one(16) << 16) | (one(8) << 8) | one(0)).toString(16).slice(1)}`)
}
const drawLand = (c, width, height, look) => {
  // From top to bottom, each stripe over the end of the one before, so no seam shows.
  for (let y = 0; y < height; y += 2) {
    c.setFillColor(mix(look.sky, Math.min(1, y / (height * 0.7))))
    c.fillRect(new Rect(0, y, width, height - y))
  }
  const sun = new Color(look.late ? '#f0c66a' : '#e0a93b')
  const r = Math.min(13, height * 0.075)
  const at = { x: width - 24 - r, y: 20 + r }
  if (look.late) {
    for (let i = 0; i < filled; i++) {
      const x = 14 + ((i * 137) % 359) / 359 * (width - 28)
      const y = height * 0.13 + ((i * 89) % 83) / 83 * height * 0.27
      // None behind the moon or the count of seals.
      if (Math.hypot(x - at.x, y - at.y) < r + 6 || (x < 84 && y < 36)) continue
      const k = 2 + (i % 3) * 0.7
      const star = new Path()
      star.addLines([[0, -1], [0.25, -0.25], [1, 0], [0.25, 0.25], [0, 1], [-0.25, 0.25], [-1, 0], [-0.25, -0.25]].map(([a, b]) => new Point(x + a * k, y + b * k)))
      star.closeSubpath()
      c.addPath(star)
      c.setFillColor(sun)
      c.fillPath()
    }
    const moon = new Path()
    const side = (radius, dx, dy, from, to) => Array.from({ length: 25 }, (_, i) => {
      const a = from + ((to - from) * i) / 24
      return new Point(at.x + dx + Math.cos(a) * radius, at.y + dy + Math.sin(a) * radius)
    })
    moon.addLines([...side(r, 0, 0, -1.2, -5.8), ...side(r * 0.84, r * 0.5, -r * 0.28, -5.35, -1.75)])
    moon.closeSubpath()
    c.addPath(moon)
    c.setFillColor(sun)
    c.fillPath()
  } else {
    c.setFillColor(new Color('#e0a93b', 0.28))
    c.fillEllipse(new Rect(at.x - r * 1.6, at.y - r * 1.6, r * 3.2, r * 3.2))
    c.setFillColor(sun)
    c.fillEllipse(new Rect(at.x - r, at.y - r, 2 * r, 2 * r))
  }
  look.hills.forEach((hill, i) => {
    const p = new Path()
    const top = height * [0.42, 0.49, 0.56][i]
    p.addLines([...Array.from({ length: 41 }, (_, j) => new Point((j / 40) * width, top - Math.sin((j / 40) * Math.PI * 2 * [0.9, 1.3, 0.8][i] + [0.4, 2.4, 4.4][i]) * height * 0.035)), new Point(width, height), new Point(0, height)])
    p.closeSubpath()
    c.addPath(p)
    c.setFillColor(new Color(hill))
    c.fillPath()
  })
}

/** Habits that belong to today. A tick counts only on the day it was made. */
const habits = kept && Array.isArray(kept.habits)
  ? kept.habits.filter((h) => h.w.includes((((today + 3) % 7) + 7) % 7)).map((h) => ({ name: h.q ? `Uzak dur: ${h.n}` : h.n, done: !!h.d && dayNumber(kept.day) === today }))
  : null
const drawTick = (c, size, done) => {
  c.setStrokeColor(white(done ? 1 : 0.55))
  c.setLineWidth(1.6)
  c.strokeEllipse(new Rect(1, 1, size - 2, size - 2))
  if (!done) return
  const p = new Path()
  p.addLines([[0.28, 0.52], [0.44, 0.68], [0.73, 0.35]].map(([a, b]) => new Point(a * size, b * size)))
  c.addPath(p)
  c.setLineWidth(size * 0.13)
  c.strokePath()
}
const addHabits = (to, list, size, gap) => list.forEach((h, i) => {
  if (i) to.addSpacer(gap)
  const row = to.addStack()
  row.centerAlignContent()
  addMarks(row, size + 2, size + 2, (c) => drawTick(c, size + 2, h.done))
  row.addSpacer(7)
  addText(row, h.name, h.done ? Font.systemFont(size) : Font.semiboldSystemFont(size), h.done ? soft : white())
  row.addSpacer()
})
const habitsSaid = () => {
  const done = habits.filter((h) => h.done).length
  return done === habits.length ? 'Hepsi tamam' : done ? `${done} tamam` : ''
}

const ringColours = ['#8fc1ff', '#ffb695', '#a8e6bf'].map((c) => new Color(c))
const goals = watch ? watch.items.filter((m) => m.p !== undefined) : []
const drawRings = (c, size) => {
  const thick = size * 0.115
  goals.forEach((m, i) => {
    const radius = size / 2 - thick / 2 - i * thick * 1.3
    const color = ringColours[i]
    ring(c, size / 2, size / 2, radius, thick, 0, 1, white(0.13))
    if (!m.p) return
    c.setFillColor(color)
    for (const e of ring(c, size / 2, size / 2, radius, thick, 0, m.p, color)) c.fillEllipse(new Rect(e.x - thick / 2, e.y - thick / 2, thick, thick))
  })
}

/** Designs chosen by the widget's Parameter. Each shows something the first one does not, or shows it another way. */
const designs = {
  /** Everything at a glance, for the largest sizes. */
  pano: {
    home(w, family) {
      if (!colour) {
        const dark = new LinearGradient()
        dark.colors = charcoal.map((c) => new Color(c))
        dark.locations = [0, 1]
        w.backgroundGradient = dark
      }
      const { width } = inside(family)
      const gap = narrow ? 8 : 10
      const card = (to) => {
        const box = to.addStack()
        box.layoutVertically()
        box.backgroundColor = white(0.08)
        box.cornerRadius = 16
        return box
      }
      const between = () => (tall ? w.addSpacer() : w.addSpacer(gap))

      // Today: the seal, the step, and who it is for.
      const top = w.addStack()
      top.centerAlignContent()
      addSeal(top, narrow ? 46 : 56)
      top.addSpacer(12)
      const words = top.addStack()
      words.layoutVertically()
      const label = s.label === s.who ? s.short : s.label
      addLine(words, label, Font.mediumSystemFont(12), named)
      words.addSpacer(2)
      addLine(words, s.main, book(narrow ? 15 : 18), white(), 2)
      if (tall && s.who && s.main !== s.who) {
        words.addSpacer(3)
        addLine(words, s.who, Font.systemFont(12), soft)
      }
      between()

      // The rings beside the days that are left.
      const pair = w.addStack()
      const half = Math.floor((width - gap) / 2)
      const high = narrow ? (tall ? 122 : 104) : tall ? 142 : 116
      const middle = (to, fill) => {
        const row = to.addStack()
        row.addSpacer()
        fill(row)
        row.addSpacer()
      }
      // A set size and margins do not mix, so these two keep their distance with spacers.
      const square = () => {
        const box = card(pair)
        box.size = new Size(half, high)
        box.addSpacer(10)
        return box
      }
      const first = square()
      const under = goals.length ? 14 : 16
      const size = high - 20 - under - 8
      if (goals.length) middle(first, (row) => addDrawing(row, size, size, (c) => drawRings(c, size)))
      else {
        first.addSpacer()
        const seal = Math.floor((half - 24 - 6 * 3) / 7)
        middle(first, (row) => addPage(row, seal, 3, 5))
        first.addSpacer()
      }
      if (goals.length) first.addSpacer()
      // Names only while they fit beside each other. They stand with the numbers below as well, in the same order.
      const namesFit = goals.length < 2 || (!narrow && goals.map((m) => m.n).join('').length < 11)
      middle(first, (row) => {
        if (!goals.length) return addText(row, counted, Font.semiboldSystemFont(12), white())
        goals.forEach((m, i) => {
          if (i) row.addSpacer(8)
          row.centerAlignContent()
          addDrawing(row, 7, 7, (c) => {
            c.setFillColor(ringColours[i])
            c.fillEllipse(new Rect(0, 0, 7, 7))
          })
          row.addSpacer(4)
          addText(row, namesFit ? `${m.n} %${Math.round(m.p * 100)}` : `%${Math.round(m.p * 100)}`, Font.semiboldSystemFont(goals.length < 2 ? 12 : 11), white())
        })
      })
      first.addSpacer(10)
      pair.addSpacer(gap)
      const second = square()
      middle(second, (row) => addMarks(row, size, size, (c) => drawDays(c, size)))
      second.addSpacer()
      middle(second, (row) => addText(row, left, Font.semiboldSystemFont(12), white()))
      second.addSpacer(10)

      if (watch) {
        between()
        const box = card(w)
        box.setPadding(10, 12, 10, 12)
        addHeading(box)
        box.addSpacer(5)
        addNumbers(box, watch.items, width - 24, { size: narrow ? 14 : watch.items.length > 2 ? 17 : 21, trend: narrow ? 18 : 26, plain: goals.length > 0 })
      }
      if (!tall && watch) return
      between()

      // The last seven days, today at the end.
      const week = card(w)
      week.setPadding(10, 12, 10, 12)
      const row = week.addStack()
      for (let i = 6; i >= 0; i--) {
        if (i < 6) row.addSpacer()
        const day = row.addStack()
        day.layoutVertically()
        const on = sealedOn(today - i)
        const dot = narrow ? 20 : 24
        const name = day.addStack()
        name.size = new Size(dot, 13)
        name.addSpacer()
        addText(name, 'PSÇPCCP'[(((today - i + 3) % 7) + 7) % 7], i ? Font.systemFont(10) : Font.boldSystemFont(10), i ? soft : white())
        name.addSpacer()
        day.addSpacer(3)
        addMarks(day, dot, dot, (c) => {
          c.setFillColor(white(on ? 1 : 0.17))
          c.fillEllipse(new Rect(2, 2, dot - 4, dot - 4))
          if (i || on) return
          c.setStrokeColor(white(0.8))
          c.setLineWidth(1.5)
          c.strokeEllipse(new Rect(2, 2, dot - 4, dot - 4))
        })
      }
      if (!tall) return
      between()

      // The words of the last seal, and what comes next.
      if (s.count) middle(w, (one) => addText(one, `“${lines[(s.count - 1) % 28]}”`, new Font('Georgia-Italic', narrow ? 14 : 16), white(), 2).centerAlignText())
      const next = stepOn(today + 1)
      const more = [
        next.action && (s.sealed || s.main !== next.action) ? `Yarın: ${next.action}` : '',
        !next.action && habits && habits.length ? (habits.some((h) => h.done) ? `Bugün ${habits.filter((h) => h.done).length} alışkanlık tamam` : `Bugün ${habits.length} alışkanlığın var`) : '',
      ].find(Boolean) || counted
      w.addSpacer(6)
      middle(w, (one) => addText(one, more, Font.systemFont(12), soft))
    },
  },
  manzara: {
    home(w, family) {
      const look = skyNow()
      const [width, height] = sizes[family]
      const c = new DrawContext()
      c.size = new Size(width, height)
      c.respectScreenScale = true
      drawLand(c, width, height, look)
      w.backgroundImage = c.getImage()
      const ink = (alpha) => new Color(look.ink, alpha)
      const large = family === 'large'
      addLine(w, counted, Font.semiboldSystemFont(12), ink(1))
      w.addSpacer()
      if (large && s.who) {
        addLine(w, s.who, Font.mediumSystemFont(14), ink(0.85), 2)
        w.addSpacer(6)
      }
      addLine(w, s.day && family !== 'small' ? `${s.short}, ${s.day}` : s.short, Font.mediumSystemFont(12), ink(0.85))
      w.addSpacer(2)
      addLine(w, s.main, book(large ? 22 : family === 'small' ? 13.5 : 17), ink(1), large || (family === 'small' && !narrow) ? 3 : 2)
    },
  },
  gun: {
    lock(w, family) {
      if (family !== 'accessoryCircular') return false
      addDrawing(w, 58, 58, (c) => drawDays(c, 58))
      return true
    },
    home(w, family) {
      const { width, height } = inside(family)
      if (family === 'medium') {
        const row = w.addStack()
        row.centerAlignContent()
        addMarks(row, height - 6, height - 6, (c) => drawDays(c, height - 6))
        row.addSpacer(16)
        const words = row.addStack()
        words.layoutVertically()
        words.size = new Size(width - height - 10, 0)
        addLine(words, s.short, Font.mediumSystemFont(13), named)
        words.addSpacer(3)
        addLine(words, s.main, book(narrow ? 15 : 18), white(), narrow ? 2 : 3)
        words.addSpacer(8)
        addLine(words, `${left}, ${s.count} mühür`, Font.systemFont(12), soft)
        return
      }
      const large = family === 'large'
      const size = large ? Math.floor(height * 0.52) : height - 24
      const row = w.addStack()
      row.addSpacer()
      addMarks(row, size, size, (c) => drawDays(c, size))
      row.addSpacer()
      w.addSpacer()
      if (large) {
        addLine(w, s.label, Font.mediumSystemFont(13), named)
        w.addSpacer(3)
        addLine(w, s.main, book(19), white(), 2)
        w.addSpacer()
      }
      const foot = w.addStack()
      if (!large) foot.addSpacer()
      addText(foot, left, Font.semiboldSystemFont(12), large ? soft : white())
      foot.addSpacer()
      if (large) addText(foot, counted, Font.mediumSystemFont(12), soft)
    },
  },
  takvim: {
    home(w, family) {
      const { width, height } = inside(family)
      const large = family === 'large'
      const gap = large ? 4 : 3
      const cell = tall ? (narrow ? 24 : 29) : large ? (narrow ? 16 : 19) : Math.floor((height - 20 - 6 * gap) / 7)
      const weeks = Math.min(20, Math.floor((width + gap) / (cell + gap)))
      const c = new DrawContext()
      c.size = new Size(weeks * (cell + gap) - gap, 7 * (cell + gap) - gap)
      c.opaque = false
      c.respectScreenScale = true
      const found = drawWeeks(c, weeks, cell, gap)
      if (large) {
        addLine(w, s.label, Font.mediumSystemFont(13), named)
        w.addSpacer(3)
        addLine(w, s.main, book(19), white(), 2)
        w.addSpacer()
      }
      const head = w.addStack()
      addText(head, found ? `${found} mühürlü gün` : 'Mühürlü günlerin', Font.semiboldSystemFont(12), white())
      head.addSpacer()
      if (family !== 'small') addText(head, `son ${weeks} hafta`, Font.systemFont(12), soft)
      if (large) w.addSpacer(8)
      else w.addSpacer()
      const row = w.addStack()
      row.addSpacer()
      const picture = row.addImage(c.getImage())
      picture.imageSize = c.size
      picture.tintColor = marks
      row.addSpacer()
    },
  },
  soz: {
    lock(w, family) {
      if (family !== 'accessoryRectangular') return false
      addText(w, s.count ? lines[(s.count - 1) % 28] : s.who || s.main, Font.semiboldSystemFont(14), white(), 3)
      return true
    },
    home(w, family) {
      // A page of the notebook: paper by day, charcoal in the dark.
      if (!colour) {
        const paper = new LinearGradient()
        paper.colors = [both('#fbf8f0', charcoal[0]), both('#f0ebdd', charcoal[1])]
        paper.locations = [0, 1]
        w.backgroundGradient = paper
      }
      const ink = colour ? white() : both('#23293a', '#ffffff')
      const quiet = colour ? soft : Color.dynamic(new Color('#5d6373'), white(0.7))
      const small = family === 'small'
      const large = family === 'large'
      const last = s.count - 1
      const line = s.count ? lines[last % 28] : s.who || s.main
      const size = small ? 28 : large ? 72 : 40
      const top = w.addStack()
      top.centerAlignContent()
      if (s.count) addDrawing(top, size, size, (c) => drawSeal(c, 0, 0, size, last, true, colour ? undefined : new Color(['#4a6fae', '#c04a38', '#35805f', '#8c4a92'][Math.floor(last / 7) % 4])))
      top.addSpacer()
      if (s.day) addText(top, s.day, Font.mediumSystemFont(12), quiet)
      w.addSpacer()
      addLine(w, line, book(small ? 15 : large ? 28 : narrow ? 17 : 20), ink, small ? 4 : large ? 4 : 2)
      w.addSpacer()
      if (!small && s.count) addLine(w, s.who || counted, Font.systemFont(large ? 14 : 12), quiet, large ? 2 : 1)
    },
  },
  halka: {
    lock(w, family) {
      if (family !== 'accessoryCircular' || !goals.length) {
        buildWatch(w, family)
        return true
      }
      addDrawing(w, 58, 58, (c) => {
        ring(c, 29, 29, 25, 6, 0, 1, white(0.25))
        if (goals[0].p) ring(c, 29, 29, 25, 6, 0, goals[0].p, white())
        c.setFont(Font.boldRoundedSystemFont(14))
        c.setTextColor(white())
        c.setTextAlignedCenter()
        c.drawTextInRect(`%${Math.round(goals[0].p * 100)}`, new Rect(0, 20, 58, 20))
      })
      return true
    },
    home(w, family) {
      // The rings have colours of their own, which need a dark ground.
      if (!colour) {
        const dark = new LinearGradient()
        dark.colors = charcoal.map((c) => new Color(c))
        dark.locations = [0, 1]
        w.backgroundGradient = dark
      }
      if (!goals.length) {
        addText(w, watch ? 'Halkalar için Proof’ta, Saatin sayfasından bir sayıya hedef koy' : 'Proof’ta saatinin sayılarını getir, sonra “Widget’ı güncelle”ye dokun', book(14), white(), 5)
        return
      }
      const { width, height } = inside(family)
      const row = (to, m, letters) => {
        const one = to.addStack()
        one.centerAlignContent()
        addDrawing(one, 8, 8, (c) => {
          c.setFillColor(ringColours[goals.indexOf(m)] || white(0.35))
          c.fillEllipse(new Rect(0, 0, 8, 8))
        })
        one.addSpacer(6)
        addText(one, m.n, Font.systemFont(letters), white(0.8))
        one.addSpacer(6)
        one.addSpacer()
        addText(one, m.t, Font.semiboldSystemFont(letters), white())
      }
      if (family === 'small') {
        const shown = ago > 0 ? goals.slice(0, 2) : goals
        const size = height - shown.length * 16 - (ago > 0 ? 16 : 0) - 6
        const top = w.addStack()
        top.addSpacer()
        addDrawing(top, size, size, (c) => drawRings(c, size))
        top.addSpacer()
        w.addSpacer()
        if (ago > 0) addLine(w, whenSaid, Font.systemFont(11), white(0.7))
        shown.forEach((m) => row(w, m, 12))
        return
      }
      const large = family === 'large'
      const size = large ? Math.floor(height * 0.56) : height
      const body = large ? w : w.addStack()
      if (!large) body.centerAlignContent()
      if (large) addHeading(w)
      const top = large ? w.addStack() : body
      if (large) top.addSpacer()
      addDrawing(top, size, size, (c) => drawRings(c, size))
      if (large) top.addSpacer()
      const list = large ? w : body
      if (!large) body.addSpacer(16)
      else w.addSpacer()
      const words = large ? list : body.addStack()
      if (!large) {
        words.layoutVertically()
        words.size = new Size(width - size - 16, 0)
        addLine(words, `Saatinden, ${whenSaid}`, Font.mediumSystemFont(12), white(0.7))
        words.addSpacer(8)
      }
      watch.items.forEach((m, i) => {
        if (i) words.addSpacer(large ? 9 : 7)
        row(words, m, large ? 15 : 13)
      })
    },
  },
  aliskanlik: {
    lock(w, family) {
      if (family !== 'accessoryRectangular' || !habits || !habits.length) return false
      const waiting = habits.filter((h) => !h.done)
      addText(w, waiting.length ? 'Alışkanlıkların' : 'Hepsi tamam', Font.semiboldSystemFont(14), white())
      for (const h of (waiting.length ? waiting : habits).slice(0, 2)) addText(w, h.name, Font.systemFont(14), white())
      return true
    },
    home(w, family) {
      if (!habits || !habits.length) {
        addText(w, habits ? 'Bugüne düşen alışkanlığın yok' : 'Proof’un Widget sayfasında “Alışkanlıklarımı da göster”i aç', book(family === 'small' ? 13 : 16), white(), 7)
        return
      }
      const small = family === 'small'
      const most = small ? (narrow ? 4 : 5) : family === 'medium' ? 8 : tall ? 12 : 9
      // What is still to do comes first, and stays in view.
      const all = [...habits.filter((h) => !h.done), ...habits.filter((h) => h.done)]
      const shown = all.slice(0, all.length > most ? most - 1 : most)
      const more = all.length - shown.length
      const head = w.addStack()
      addText(head, small ? 'Bugün' : 'Bugünkü alışkanlıkların', Font.semiboldSystemFont(12), soft)
      head.addSpacer()
      addText(head, habitsSaid(), Font.mediumSystemFont(12), soft)
      w.addSpacer(small ? 7 : 10)
      if (family === 'medium' && shown.length + (more ? 1 : 0) > 4) {
        const row = w.addStack()
        row.topAlignContent()
        const half = Math.floor((inside(family).width - 14) / 2)
        for (const second of [false, true]) {
          const part = second ? shown.slice(4) : shown.slice(0, 4)
          if (second) row.addSpacer(14)
          const side = row.addStack()
          side.layoutVertically()
          side.size = new Size(half, 0)
          addHabits(side, part, 13, narrow ? 5 : 8)
          if (more && second) {
            side.addSpacer(narrow ? 5 : 8)
            addLine(side, `ve ${more} tane daha`, Font.systemFont(12), soft)
          }
        }
      } else {
        addHabits(w, shown, small ? 12 : family === 'large' ? 16 : 14, small ? (narrow ? 5 : 6) : family === 'large' ? 11 : narrow ? 5 : 8)
        if (more) {
          w.addSpacer(5)
          addLine(w, `ve ${more} tane daha`, Font.systemFont(12), soft)
        }
      }
      w.addSpacer()
      if (family === 'large' && !more && habits.length < 8) {
        addLine(w, s.short, Font.mediumSystemFont(12), named)
        w.addSpacer(2)
        addLine(w, s.main, book(17), white(), 2)
      }
    },
  },
}

const build = (asking) => {
  const family = known.test(String(asking)) ? asking : 'large'
  const w = new ListWidget()
  // Looked at again at the next full hour, so morning and evening change on time.
  w.refreshAfterDate = new Date((Math.floor(now.getTime() / 3600000) + 1) * 3600000 + 5000)

  const page = kept && designs[design]
  if (page && family.startsWith('accessory') && page.lock && page.lock(w, family)) return w
  const own = onlyWatch && family !== 'large'
  if (own && family.startsWith('accessory')) {
    buildWatch(w, family)
    return w
  }
  if (family === 'accessoryInline') {
    addText(w, s.sealed ? 'Proof: mühürlendi' : s.main, Font.systemFont(15), white())
    return w
  }
  if (family === 'accessoryCircular') {
    w.addAccessoryWidgetBackground = true
    addText(w, String(s.count), Font.boldSystemFont(20), white()).centerAlignText()
    addText(w, 'mühür', Font.systemFont(10), white()).centerAlignText()
    return w
  }
  if (family === 'accessoryRectangular') {
    addText(w, s.short, Font.semiboldSystemFont(14), white())
    addText(w, s.main, Font.systemFont(14), white(), 2)
    return w
  }

  const gradient = new LinearGradient()
  gradient.colors = grounds
  gradient.locations = [0, 1]
  gradient.startPoint = new Point(0, 0)
  gradient.endPoint = new Point(1, 1)
  w.backgroundGradient = gradient
  w.setPadding(16, 16, 16, 16)
  if (page && !family.startsWith('accessory') && !(design === 'pano' && /^(small|medium)$/.test(family))) {
    page.home(w, family)
    return w
  }
  if (own) {
    buildWatch(w, family)
    return w
  }

  if (family === 'small' && fresh) {
    w.setPadding(14, 14, 14, 14)
    const top = w.addStack()
    top.centerAlignContent()
    addSeal(top, narrow ? 30 : 36)
    top.addSpacer(8)
    const side = top.addStack()
    side.layoutVertically()
    addText(side, counted, Font.semiboldSystemFont(12), white())
    if (s.day) addText(side, s.day, Font.systemFont(11), soft)
    w.addSpacer()
    addText(w, s.short, Font.mediumSystemFont(11), named)
    w.addSpacer(1)
    addText(w, s.main, book(14), white(), narrow ? 1 : 2)
    w.addSpacer()
    const row = w.addStack()
    fresh.items.slice(0, 2).forEach((m, i) => {
      if (i) {
        row.addSpacer(8)
        row.addSpacer()
      }
      const one = row.addStack()
      one.layoutVertically()
      addText(one, ago === 1 ? `${m.n}, dün` : m.n, Font.systemFont(10), soft)
      addText(one, m.t, Font.semiboldSystemFont(13), white())
    })
    if (fresh.items.length === 1) row.addSpacer()
    return w
  }

  if (family === 'small') {
    const top = w.addStack()
    top.centerAlignContent()
    addSeal(top, narrow ? 42 : 50)
    top.addSpacer(8)
    const side = top.addStack()
    side.layoutVertically()
    addText(side, counted, Font.semiboldSystemFont(13), white())
    if (s.day) addText(side, s.day, Font.systemFont(12), soft)
    w.addSpacer()
    addText(w, s.short, Font.mediumSystemFont(12), named)
    w.addSpacer(2)
    addText(w, s.main, book(narrow ? 14 : 15), white(), 3)
    return w
  }

  const large = family !== 'medium'
  if (fresh) {
    const long = s.who.length > 34
    if (large) {
      addLine(w, s.who || 'Proof', book(long ? 15 : 17), white(), 2)
      w.addSpacer()
    }
    const top = w.addStack()
    top.centerAlignContent()
    addSeal(top, large ? (narrow ? 50 : 62) + (tall ? 14 : 0) : narrow ? 42 : 50)
    top.addSpacer(12)
    const words = top.addStack()
    words.layoutVertically()
    // In the medium size who they are becoming gives way to the numbers.
    const label = s.label === s.who ? s.short : s.label
    addText(words, s.day ? `${label}, ${s.day}` : label, Font.mediumSystemFont(12), named)
    words.addSpacer(2)
    addText(words, s.main, book(narrow ? 15 : large ? 18 : 16), white(), narrow && !large ? 1 : 2)
    top.addSpacer()
    w.addSpacer()
    if (large) {
      const panel = w.addStack()
      panel.layoutVertically()
      panel.backgroundColor = white(0.1)
      panel.cornerRadius = 14
      panel.setPadding(9, 11, 9, 11)
      addHeading(panel)
      panel.addSpacer(5)
      addNumbers(panel, fresh.items, wide - 22, { size: narrow ? 14 : fresh.items.length > 2 ? 17 : 22, trend: (narrow ? 18 : 24) + (tall ? 20 : 0) })
      w.addSpacer()
      const size = tall ? (narrow ? 27 : 32) : narrow ? 18 : long ? 20 : 23
      const page = w.addStack()
      page.addSpacer()
      addPage(page, size, (wide - 7 * size) / 6 > 18 ? 18 : (wide - 7 * size) / 6, tall ? 9 : narrow ? 3 : 4)
      page.addSpacer()
    } else {
      addHeading(w)
      w.addSpacer(3)
      addNumbers(w, fresh.items, wide, { size: narrow ? 15 : fresh.items.length > 2 ? 17 : 20 })
    }
    return w
  }
  if (large) {
    addText(w, s.who || 'Proof', book(17), white(), 2)
    w.addSpacer(10)
  }
  const row = w.addStack()
  row.centerAlignContent()
  const left = row.addStack()
  left.layoutVertically()
  const size = narrow ? 70 : large ? 84 : 92
  // A set size, so long words never push into the seal.
  left.size = new Size(size, !large && s.day ? size + 22 : size)
  addSeal(left, size)
  if (!large && s.day) {
    left.addSpacer(6)
    const under = left.addStack()
    under.size = new Size(size, 16)
    under.addSpacer()
    addText(under, s.day, Font.mediumSystemFont(13), soft)
    under.addSpacer()
  }
  row.addSpacer(16)
  const words = row.addStack()
  words.layoutVertically()
  const identity = !s.sealed && s.label === s.who
  addText(words, large && identity ? s.short : s.label, Font.mediumSystemFont(13), named, identity ? 2 : 1)
  words.addSpacer(3)
  addText(words, s.main, book(narrow ? 16 : 19), white(), 3)
  if (!large) {
    words.addSpacer(narrow ? 8 : 12)
    addDots(words, narrow ? 8 : 9.5)
  }
  row.addSpacer()
  if (large) {
    w.addSpacer()
    addPage(w, narrow ? 29 : 34, narrow ? 8 : 10, 6)
    w.addSpacer()
    const foot = w.addStack()
    addText(foot, counted, Font.mediumSystemFont(13), soft)
    foot.addSpacer()
    if (s.day) addText(foot, s.day, Font.mediumSystemFont(13), soft)
  }
  return w
}

/** Two reminders a day for the week ahead, each with that day's own step. A closed day stays quiet. */
const remind = async () => {
  const times = (kept && kept.remind) || {}
  const wanted = new Set()
  for (let i = 0; i < 7; i++) {
    for (const part of ['morning', 'evening']) {
      if (!times[part]) continue
      const [hour, minute] = times[part].split(':').map(Number)
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hour, minute)
      const { day } = clock(at)
      const number = day - dayNumber(goalOn(day).start) + 1
      if (at <= now || number < 1 || number > 28) continue
      const { action, planned, sealed, written } = stepOn(day)
      if (part === 'morning' ? action && !planned : sealed || written) continue
      const n = new Notification()
      // The phone's own date, so no two reminders ever share a name.
      n.identifier = `proof-${part}-${Date.UTC(at.getFullYear(), at.getMonth(), at.getDate()) / 86400000}`
      n.threadIdentifier = 'proof'
      n.title = part === 'evening' ? 'Mühür vakti' : action ? 'Bugünkü adımın' : 'Günaydın'
      n.body = action || (part === 'evening' ? 'Bugün nasıl geçti?' : 'Bugünkü küçük adımın ne?')
      n.sound = 'default'
      n.setTriggerDate(at)
      await n.schedule()
      wanted.add(n.identifier)
    }
  }
  // Only Proof's own reminders are ever taken away.
  const old = (await Notification.allPending()).map((n) => n.identifier).filter((id) => String(id).startsWith('proof-') && !wanted.has(id))
  if (old.length) await Notification.removePending(old)
}
const tryRemind = async () => {
  try { await remind() } catch (e) { /* Not allowed to notify: the widget still works. */ }
}

if (config.runsInWidget) {
  Script.setWidget(build(config.widgetFamily))
  await tryRemind()
} else if (given !== null) {
  // Started by the shortcut: it keeps the numbers and stays out of the way.
  Script.setWidget(build('medium'))
  Script.setShortcutOutput(answer)
} else {
  await tryRemind()
  // Opened from Proof: shows what the widget says now.
  await build('medium').presentMedium()
}
Script.complete()
