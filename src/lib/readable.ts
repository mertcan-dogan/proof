import { areas } from '../content/compass'
import { trapOf } from '../content/traps'
import { traitOf } from '../content/traits'
import type { JournalData } from './backup'
import { formatFullDay, formatWeek } from './dates'
import { timesDone } from './habits'
import { ofKind } from './records'
import { isBlank, isBlankReview } from './types'
import { metricsOf, show } from './watch'

const did = { yes: 'Evet', partly: 'Kısmen', no: 'Hayır' }

const reached = { yes: 'Oldu', partly: 'Kısmen', no: 'Henüz değil' }

/** The whole journal as plain text, for reading, printing or keeping. */
export function readableJournal({ goals, entries, reviews, records }: JournalData): string {
  const out: string[] = []
  const heading = (s: string) => out.push('', s, '='.repeat(Array.from(s).length))
  const line = (label: string, text: string | null | undefined) => { if (text?.trim()) out.push(`${label}: ${text.trim()}`) }
  const byDate = <T extends { date: string }>(xs: T[]) => xs.toSorted((a, b) => a.date.localeCompare(b.date))
  out.push('PROOF GÜNLÜĞÜM')

  for (const g of goals.toSorted((a, b) => a.startDate.localeCompare(b.startDate))) {
    heading(`HEDEF: ${g.wish}`)
    line('Kimliğim', `Ben her gün ${g.identity} biriyim.`)
    line('Başlangıç', formatFullDay(g.startDate))
    line('Sonuç', g.outcome)
    line('Engel', g.obstacle)
    line('Planım', `Eğer ${g.plan.ifText}, o zaman ${g.plan.thenText}.`)
    if (g.finalReview?.reached) line('Dileğim ne oldu', reached[g.finalReview.reached])
    line('Bu 28 günde değişen', g.finalReview?.changed)
    line('Gurur duyduğum kanıt', g.finalReview?.proudest)
    line('Taşıdığım', g.finalReview?.carry)
    for (const t of byDate(ofKind(records, 'target').filter((t) => t.goalId === g.id))) {
      line(`Haftanın hedefi, ${formatWeek(t.date)}`, `${t.text}${t.done ? ' (tamam)' : ''}`)
    }
    for (const e of byDate(entries.filter((e) => e.goalId === g.id && !isBlank(e)))) {
      out.push('', formatFullDay(e.date))
      line('Adımım', e.action)
      line('Ne zaman ve nerede', e.whenWhere)
      line('Yaptım mı', e.did && did[e.did])
      line('Kanıtım', e.proof)
      if (e.obstacleShowed) line('Engel çıktı', e.usedPlan === null ? 'Evet' : e.usedPlan ? 'Evet, planımı uyguladım' : 'Evet, planımı uygulamadım')
      if (e.mood !== null) line('Ruh hâlim', `${e.mood} / 5`)
      line('Notlar', e.notes)
    }
  }

  const weeks = reviews.filter((r) => !isBlankReview(r)).toSorted((a, b) => a.week.localeCompare(b.week))
  if (weeks.length) heading('HAFTALIK DEĞERLENDİRMELER')
  for (const r of weeks) {
    out.push('', formatWeek(r.week))
    line('Ne ilerledi', r.moved)
    line('Ne engel oldu', r.blocked)
    line('Neyi değiştireceğim', r.change)
  }

  const section = <T,>(title: string, items: T[], write: (item: T) => void) => {
    if (!items.length) return
    heading(title)
    for (const item of items) {
      out.push('')
      write(item)
    }
  }
  const checks = ofKind(records, 'check')
  section('ALIŞKANLIKLAR', ofKind(records, 'habit'), (h) => out.push(`${h.name}: ${timesDone(h, checks.filter((c) => c.habitId === h.id).length)}`))
  section('KARAKTER GÖREVLERİ', byDate(ofKind(records, 'mission').filter((m) => m.done)), (m) => {
    out.push(`${formatFullDay(m.date)}, ${traitOf(m.trait)?.name ?? ''}`, m.text)
    line('Notum', m.note)
  })
  section('KARAKTER BÖLÜMLERİM', byDate(ofKind(records, 'focus').filter((f) => f.why.trim() || f.learned.trim())), (f) => {
    out.push(`${formatFullDay(f.date)}, ${traitOf(f.trait)?.name ?? ''}`)
    line('Neden seçtim', f.why)
    line('Öğrendiğim', f.learned)
  })
  section('TARTTIĞIM DÜŞÜNCELER', byDate(ofKind(records, 'thought').filter((t) => t.done)), (t) => {
    out.push(formatFullDay(t.date))
    line('Olay', t.situation)
    line('İlk düşünce', `${t.thought} (%${t.before ?? 0})`)
    line('Tuzaklar', t.traps.map((id) => trapOf(id)?.name).filter(Boolean).join(', '))
    line('Hissettiğim', t.feelings.join(', '))
    line('Destekleyen', t.supports)
    line('Karşı çıkan', t.against)
    line('Dengeli düşünce', `${t.balanced} (ilk düşünceye inancım: %${t.after ?? 0})`)
    line('Adımım', t.step)
  })
  section('DÜŞÜNCE DENEYLERİ', byDate(ofKind(records, 'experiment').filter((e) => e.prediction.trim() || e.test.trim())), (e) => {
    out.push(formatFullDay(e.date))
    line('İnancım', e.belief)
    line('Tahminim', e.prediction)
    line(e.done ? 'Yaptığım deney' : 'Yapacağım deney', e.test)
    line('Olan', e.result)
    line('Öğrendiğim', e.learned)
  })
  section('YENİ HİKÂYELERİM', ofKind(records, 'belief'), (b) => {
    out.push(`${b.old} → ${b.fresh}`)
    for (const e of b.evidence) out.push(`- ${formatFullDay(e.date)}: ${e.text}`)
  })
  section('KARARLARIM', byDate(ofKind(records, 'decision').filter((d) => d.made)), (d) => {
    out.push(`${formatFullDay(d.date)}: ${d.question}`)
    line('Seçeneklerim', d.options)
    line('Seçimim', d.choice)
    line('Nedenim', d.why)
    line('Bedeli', d.cost)
    line('Beklediğim', d.expect)
    line('Olan', d.result)
    line('Öğrendiğim', d.learned)
  })
  section('EĞER, O ZAMAN PLANLARIM', ofKind(records, 'plan'), (p) => out.push(`Eğer ${p.ifText}, o zaman ${p.thenText}. (${p.used.length} gün uyguladım)`))
  section('İYİ GİDEN ŞEYLER', byDate(ofKind(records, 'good').filter((g) => g.items.some((t) => t.trim()))), (g) => out.push(`${formatFullDay(g.date)}: ${g.items.map((t) => t.trim()).filter(Boolean).join(' / ')}`))
  section('CEVAPLARIM', byDate(ofKind(records, 'answer').filter((a) => a.text.trim())), (a) => out.push(`${formatFullDay(a.date)}, ${a.question}`, a.text))
  section('YOLCULUK NOTLARIM', ofKind(records, 'course'), (c) => { for (const d of c.days) out.push(`- ${formatFullDay(d.date)}: ${d.text}`) })
  section('ODAK SÜRELERİM', byDate(ofKind(records, 'session')), (s) => out.push(`${formatFullDay(s.date)}: ${s.minutes} dakika${s.label.trim() ? `, ${s.label.trim()}` : ''}`))
  section('SAATİMDEN', byDate(ofKind(records, 'watch').filter((w) => Object.keys(w.values).length > 0)), (w) => out.push(`${formatFullDay(w.date)}: ${metricsOf(ofKind(records, 'watchset')[0]).filter((m) => w.values[m.id] !== undefined).map((m) => `${m.name} ${show(m, w.values[m.id]!)}`).join(', ')}`))
  section('PUSULAM', byDate(ofKind(records, 'compass').filter((c) => c.done)), (c) => {
    out.push(formatFullDay(c.date), areas.map(([id, name]) => `${name}: ${c.scores[id] ?? '-'}`).join(', '))
    line('İlgi isteyen', areas.find(([id]) => id === c.area)?.[1])
    line('Küçük adımım', c.step)
  })
  section('SIRADAKİ HEDEFLER', ofKind(records, 'dream'), (d) => {
    out.push(`${d.text}${d.done ? ' (tamam)' : ''}`)
    line('Neden', d.why)
  })
  // A sealed letter stays sealed here too.
  section('AÇTIĞIM MEKTUPLAR', byDate(ofKind(records, 'letter').filter((l) => l.opened)), (l) => out.push(formatFullDay(l.date), l.text))
  const me = ofKind(records, 'profile')[0]
  if (me && (me.vision.trim() || me.values.length || me.rules.length || me.note.trim())) {
    heading('OLMAK İSTEDİĞİM KİŞİ')
    line('Bir yıl sonraki günüm', me.vision)
    line('Değerlerim', me.values.join(', '))
    line('Kurallarım', me.rules.join(' / '))
    line('Zor bir andaki bana not', me.note)
  }
  return `${out.join('\n').trim()}\n`
}
