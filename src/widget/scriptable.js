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

const say = () => {
  if (!kept) return { sealed: false, label: 'Proof', main: 'Proof’tan ilk bilgiyi gönder', under: '', count: 0 }
  const fresh = dayNumber(kept.day) === today
  const number = today - dayNumber(kept.start) + 1
  const under = number < 1 ? '28 günün yakında başlıyor' : number > 28 ? '28 günün tamamlandı' : `28 günün ${number}. günü`
  const base = { count: kept.count, under, who: kept.who }
  if (fresh && kept.sealed) return { ...base, sealed: true, label: 'Bugün mühürlendi', main: kept.action || 'Bir adım attın' }
  if (fresh && kept.written) return { ...base, sealed: false, label: 'Bugünü yazdın', main: 'Yarın yeni bir sayfa' }
  if (fresh && kept.action) return { ...base, sealed: false, label: evening ? 'Akşam, mühür vakti' : 'Bugünkü adımın', main: kept.action }
  return { ...base, sealed: false, label: evening ? 'Akşam' : 'Sabah', main: evening ? 'Bugünü yazma vakti' : 'Bugün için küçük bir adım seç' }
}
const s = say()
// A full page stays until the next seal begins a new one.
const filled = s.count ? ((s.count - 1) % 28) + 1 : 0

const ground = Color.dynamic(new Color('#2c4c86'), new Color('#1b2a4a'))
const ink = new Color('#ffffff')
const soft = new Color('#ffffff', 0.8)
const pale = new Color('#ffffff', 0.22)

const sealPath = (x, y, size) => {
  const at = (r, i) => new Point(x + size * (0.5 + Math.cos((i / 28) * Math.PI * 2) * r), y + size * (0.5 + Math.sin((i / 28) * Math.PI * 2) * r))
  const path = new Path()
  path.move(at(0.45, 0))
  for (let i = 0; i < 28; i += 2) path.addQuadCurve(at(0.45, i + 2), at(0.55, i + 1))
  path.closeSubpath()
  return path
}
const canvas = (width, height, paint) => {
  const c = new DrawContext()
  c.size = new Size(width, height)
  c.opaque = false
  c.respectScreenScale = true
  paint(c)
  return c.getImage()
}
const fill = (c, path, color) => { c.addPath(path); c.setFillColor(color); c.fillPath() }

const addSeal = (to, size) => {
  const seal = to.addStack()
  seal.size = new Size(size, size)
  seal.backgroundImage = canvas(size, size, (c) => fill(c, sealPath(0, 0, size), s.sealed ? ink : pale))
  seal.centerAlignContent()
  const symbol = SFSymbol.named(s.sealed ? 'checkmark' : evening ? 'moon.fill' : 'sun.max.fill')
  symbol.applyFont(Font.boldSystemFont(size * 0.4))
  const picture = seal.addImage(symbol.image)
  picture.imageSize = new Size(size * 0.42, size * 0.42)
  picture.tintColor = s.sealed ? ground : ink
}
const addText = (to, text, font, color, lines = 1) => {
  const t = to.addText(text)
  t.font = font
  t.textColor = color
  t.lineLimit = lines
  t.minimumScaleFactor = 0.75
  return t
}
const addPage = (to, columns, size, gap) => {
  const rows = 28 / columns
  const width = columns * size + (columns - 1) * gap
  const height = rows * size + (rows - 1) * gap
  const picture = to.addImage(canvas(width, height, (c) => {
    for (let i = 0; i < 28; i++) fill(c, sealPath((i % columns) * (size + gap), Math.floor(i / columns) * (size + gap), size), i < filled ? ink : pale)
  }))
  picture.imageSize = new Size(width, height)
}
const counted = s.count ? `${s.count} mühür` : 'İlk mührün'

const build = (family) => {
  const w = new ListWidget()
  // Looked at again at the next full hour, so morning and evening change on time.
  w.refreshAfterDate = new Date((Math.floor(now.getTime() / 3600000) + 1) * 3600000 + 5000)

  if (family === 'accessoryInline') {
    addText(w, s.sealed ? 'Proof: mühürlendi' : s.main, Font.systemFont(15), ink)
    return w
  }
  if (family === 'accessoryCircular') {
    w.addAccessoryWidgetBackground = true
    const n = addText(w, String(s.count), Font.boldSystemFont(20), ink)
    n.centerAlignText()
    addText(w, 'mühür', Font.systemFont(10), ink).centerAlignText()
    return w
  }
  if (family === 'accessoryRectangular') {
    addText(w, s.label, Font.semiboldSystemFont(14), ink)
    addText(w, s.main, Font.systemFont(14), ink, 2)
    return w
  }

  w.backgroundColor = ground
  w.setPadding(16, 16, 16, 16)
  if (family === 'small') {
    const top = w.addStack()
    top.centerAlignContent()
    addSeal(top, 44)
    top.addSpacer(8)
    addText(top, counted, Font.semiboldRoundedSystemFont(14), soft)
    w.addSpacer()
    addText(w, s.label, Font.regularRoundedSystemFont(12), soft)
    w.addSpacer(2)
    addText(w, s.main, Font.boldRoundedSystemFont(16), ink, 3)
    return w
  }

  const large = family !== 'medium'
  if (large && s.who) {
    addText(w, s.who, Font.semiboldRoundedSystemFont(17), ink, 2)
    w.addSpacer(12)
  }
  const row = w.addStack()
  row.centerAlignContent()
  addSeal(row, 76)
  row.addSpacer(14)
  const words = row.addStack()
  words.layoutVertically()
  addText(words, s.label, Font.regularRoundedSystemFont(13), soft)
  words.addSpacer(2)
  addText(words, s.main, Font.boldRoundedSystemFont(19), ink, 3)
  row.addSpacer()
  w.addSpacer()
  if (large) {
    addPage(w, 7, 32, 9)
    w.addSpacer()
  }
  const foot = w.addStack()
  foot.centerAlignContent()
  addText(foot, s.under ? `${counted}, ${s.under}` : counted, Font.regularRoundedSystemFont(13), soft)
  if (!large) {
    foot.addSpacer()
    addPage(foot, 14, 6, 2)
  }
  return w
}

if (config.runsInWidget) {
  Script.setWidget(build(config.widgetFamily))
} else {
  // Opened from Proof: shows what the widget says now.
  await build('medium').presentMedium()
}
Script.complete()
