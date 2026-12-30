/** The strength of a shape together with everything it sits in. */
function strength(el: Element, top: Element): number {
  let n = 1
  for (let e: Element | null = el; e && e !== top; e = e.parentElement) n *= Number(getComputedStyle(e).opacity || 1)
  return n
}

function outline(el: Element): Path2D | null {
  const n = (name: string) => Number(el.getAttribute(name) ?? 0)
  if (el.tagName === 'rect') {
    const box = new Path2D()
    box.roundRect(n('x'), n('y'), n('width'), n('height'), n('rx'))
    return box
  }
  const path = new Path2D(el.tagName === 'path' ? el.getAttribute('d') ?? '' : undefined)
  if (el.tagName === 'circle') path.arc(n('cx'), n('cy'), n('r'), 0, Math.PI * 2)
  else if (el.tagName === 'ellipse') path.ellipse(n('cx'), n('cy'), n('rx'), n('ry'), 0, 0, Math.PI * 2)
  else if (el.tagName === 'line') {
    path.moveTo(n('x1'), n('y1'))
    path.lineTo(n('x2'), n('y2'))
  } else if (el.tagName !== 'path') return null
  return path
}

/**
 * Paints a drawing that is on the page into a picture, with the colours it has
 * there. Knows paths, circles, ellipses, lines, boxes and lines of text. The
 * ground is filled from top to bottom with the given colours.
 */
export function paint(svg: SVGSVGElement, sky: string[], width: number, height: number): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d')!
  const box = svg.viewBox.baseVal
  // Fills the picture whatever its shape, and keeps the ground at the bottom.
  const k = Math.max(width / box.width, height / box.height)
  const left = (width - box.width * k) / 2
  const top = height - box.height * k
  const base = svg.getScreenCTM()!.inverse()

  const air = c.createLinearGradient(0, 0, 0, height)
  sky.forEach((colour, i) => air.addColorStop(i / (sky.length - 1), colour))
  c.fillStyle = air
  c.fillRect(0, 0, width, height)

  for (const el of svg.querySelectorAll<SVGGraphicsElement>('path, circle, ellipse, line, rect, text')) {
    const style = getComputedStyle(el)
    const m = base.multiply(el.getScreenCTM()!)
    c.setTransform(k * m.a, k * m.b, k * m.c, k * m.d, left + k * m.e, top + k * m.f)
    c.globalAlpha = strength(el, svg)
    if (el.tagName === 'text') {
      c.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      c.textAlign = 'center'
      c.fillStyle = style.fill
      c.fillText(el.textContent ?? '', Number(el.getAttribute('x')), Number(el.getAttribute('y')))
      continue
    }
    const shape = outline(el)
    if (!shape) continue
    if (style.fill !== 'none') {
      c.fillStyle = style.fill
      c.fill(shape)
    }
    if (style.stroke !== 'none') {
      c.strokeStyle = style.stroke
      c.lineWidth = parseFloat(style.strokeWidth)
      c.lineCap = style.strokeLinecap as CanvasLineCap
      c.lineJoin = style.strokeLinejoin as CanvasLineJoin
      c.stroke(shape)
    }
  }
  return new Promise((done, failed) => canvas.toBlob((b) => (b ? done(b) : failed(new Error('The picture could not be made.'))), 'image/png'))
}

/** Breaks a sentence into as few lines as fit the width, and makes them about equally long. */
export function wrap(text: string, size: number, width: number, measure: (t: string) => number = measureSerif(size)): string[] {
  const best = breakAt(text, width, measure)
  for (let w = width * 0.97; w > width / 3; w -= width * 0.03) {
    const lines = breakAt(text, w, measure)
    if (lines.length > best.length || lines.some((l) => measure(l) > w)) break
    best.splice(0, best.length, ...lines)
  }
  return best
}

/** The largest letters with which a sentence fits, or the smallest ones and an end cut short. */
export function fitWords(text: string, width: number, height: number, measureAt: (size: number) => (t: string) => number = measureSerif, sizes = [27, 24, 21, 18, 16, 14]) {
  for (const size of sizes) {
    const measure = measureAt(size)
    const lines = wrap(text, size, width, measure)
    if (lines.length * size * 1.37 <= height && lines.every((l) => measure(l) <= width)) return { size, lines, cut: false }
  }
  const measure = measureAt(14)
  const letters = wrap(text, 14, width, measure).flatMap((line) => {
    const parts = ['']
    for (const c of line) {
      if (measure(parts.at(-1)! + c) > width) parts.push(c)
      else parts[parts.length - 1] += c
    }
    return parts
  })
  const most = Math.floor(height / (14 * 1.37))
  const cut = letters.length > most
  return { size: 14, lines: cut ? [...letters.slice(0, most - 1), `${letters[most - 1]!.slice(0, -2).trimEnd()}…`] : letters, cut }
}

function breakAt(text: string, width: number, measure: (t: string) => number): string[] {
  const lines: string[] = []
  for (const word of text.trim().split(/\s+/)) {
    const last = lines.at(-1)
    if (last !== undefined && measure(`${last} ${word}`) <= width) lines[lines.length - 1] = `${last} ${word}`
    else if (word) lines.push(word)
  }
  return lines
}

function measureSerif(size: number) {
  const c = document.createElement('canvas').getContext('2d')
  if (!c) return (t: string) => t.length * size * 0.52
  c.font = `${size}px ${getComputedStyle(document.documentElement).getPropertyValue('--font-serif') || 'serif'}`
  return (t: string) => c.measureText(t).width
}
