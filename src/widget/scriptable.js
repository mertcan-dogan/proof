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

/** The watch's numbers, while they are from today or yesterday. A widget of their own shows older ones too, with their age. */
const onlyWatch = /^\s*(saat|sağlık|saglik)/i.test(String(args.widgetParameter || ''))
const watch = kept && kept.watch && Array.isArray(kept.watch.items) && kept.watch.items.length ? kept.watch : null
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
const grounds = (s.sealed
  ? [['#3d66ae', '#2c4c86'], ['#c04a38', '#a03224'], ['#35805f', '#246049'], ['#8c4a92', '#6b3471']][Math.floor(which / 7) % 4]
  : evening ? ['#2b3760', '#1b2340'] : ['#4a6fae', '#35578f']).map((c, i) => both(c, charcoal[i]))
/** Small words beside the ones that matter. */
const soft = Color.dynamic(white(0.82), white(0.64))
/** The line that says what the big words are. On a sealed day it is clay in the dark. */
const named = s.sealed ? Color.dynamic(white(0.82), new Color('#e39272')) : soft
/** Bars, dots and trends. They are drawn in white and tinted afterwards, so they follow the phone when it turns dark. */
const marks = both('#ffffff', '#64a7f8')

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

const drawSeal = (c, x, y, size, number, pressed) => {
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
  c.setFillColor(white(pressed ? 1 : 0.16))
  c.fillPath()

  const ink = pressed ? inks[row] : white(0.9)
  c.setStrokeColor(pressed ? ink : white(0.3))
  c.setLineWidth(1.2 * k)
  c.strokeEllipse(round(32, 32, 22.5))
  for (const { kind, points } of pictures[number % 7]) {
    // The vein of the leaf is cut out of it, so an unpressed seal goes without.
    if (kind === 'v' && !pressed) continue
    const color = kind === 'v' ? white() : ink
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
const wide = (screen < 375 ? 292 : screen < 390 ? 321 : screen < 414 ? 338 : 360) - 32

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
const addNumbers = (to, items, width, { size, trend }) => {
  const gap = 12
  const each = Math.floor((width - gap * (items.length - 1)) / items.length)
  const bars = items.some((m) => m.p !== undefined)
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

const build = (family) => {
  const w = new ListWidget()
  // Looked at again at the next full hour, so morning and evening change on time.
  w.refreshAfterDate = new Date((Math.floor(now.getTime() / 3600000) + 1) * 3600000 + 5000)

  const own = onlyWatch && !/^(large|extraLarge)$/i.test(family)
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
    addSeal(top, large ? (narrow ? 50 : 62) : narrow ? 42 : 50)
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
      addNumbers(panel, fresh.items, wide - 22, { size: narrow ? 14 : fresh.items.length > 2 ? 17 : 22, trend: narrow ? 18 : 24 })
      w.addSpacer()
      const size = narrow ? 18 : long ? 20 : 23
      const page = w.addStack()
      page.addSpacer()
      addPage(page, size, (wide - 7 * size) / 6 > 18 ? 18 : (wide - 7 * size) / 6, narrow ? 3 : 4)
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
} else {
  await tryRemind()
  // Opened from Proof: shows what the widget says now.
  await build('medium').presentMedium()
}
Script.complete()
