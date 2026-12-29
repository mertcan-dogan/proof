import { insightsFor } from './insights'
import { courses } from '../content/courses'
import { addDays, type DayKey } from './dates'
import { isStamped } from './stamps'
import { habitStats, type Habit } from './habits'
import { currentFocus } from './growth'
import type { PageName } from './nav'
import { ofKind, type AnyRecord } from './records'
import { planTried, type Entry, type Goal } from './types'

export interface Nudge { id: string; title: string; text: string; button: string; page: PageName; target?: string; due?: DayKey }

/**
 * At most one suggestion for the day, the most useful first. Anything put away
 * stays away for a week.
 */
export function nudgeFor(entries: Entry[], records: AnyRecord[], today: DayKey, goal?: Goal, /** Shown a few times without an answer. */ resting: (id: string) => boolean = () => false): Nudge | null {
  const away = ofKind(records, 'seen').flatMap((s) => s.hidden).filter((h) => h.date > addDays(today, -7))
  // Putting one new corner away is an answer for that day, not a call for the next one.
  // So is having begun one: finishing it should not be rewarded with the next.
  const begun = ['profile', 'letter', 'plan', 'course', 'compass', 'belief'].some((t) => records.some((r) => r.type === t && r.date === today))
  const enough = begun || away.some((h) => h.date === today && h.text.startsWith('new-'))
  // Looked for one at a time, so nothing is worked out that will not be shown.
  for (const n of found(entries, records, today, goal)) {
    if (!away.some((h) => h.text === n.id) && !(enough && n.id.startsWith('new-')) && (n.due || !resting(n.id))) return n
  }
  return null
}

function* found(entries: Entry[], records: AnyRecord[], today: DayKey, goal?: Goal): Generator<Nudge> {
  const letter = ofKind(records, 'letter').find((l) => l.sealed && !l.opened && l.openOn <= today)
  if (letter) yield { id: `letter-${letter.id}`, title: 'Geçmişten bir mektubun var', text: 'Kendine yazdığın mektubun günü geldi.', button: 'Mektubu gör', page: 'letter', target: letter.id, due: letter.openOn }

  const decision = ofKind(records, 'decision').find((d) => d.made && !d.done && d.due <= today)
  if (decision) yield { id: `decision-${decision.id}`, title: 'Bir kararına dönüp bakma zamanı', text: decision.question, button: 'Karara bak', page: 'decision', target: decision.id, due: decision.due }

  const test = ofKind(records, 'experiment').find((e) => e.started && !e.done && e.due <= today)
  if (test) yield { id: `test-${test.id}`, title: 'Deneyinin sonucu ne oldu?', text: test.prediction, button: 'Sonucu yaz', page: 'experiment', target: test.id, due: test.due }

  const recent = entries.filter((e) => e.date < today && e.date >= addDays(today, -7))
  // The plan belongs to this goal, and only the days since it was last changed can judge it.
  const plan = goal && planTried(goal, recent)
  if (plan && plan.met >= 3 && plan.used <= 1) {
    yield { id: 'plan', title: 'Engel birkaç gündür karşına çıkıyor', text: 'Şimdiki planın o ana tam uymuyor olabilir. Daha küçük bir “o zaman” dene.', button: 'Plana bak', page: 'week' }
  }

  const low = recent.filter((e) => e.mood !== null && e.mood <= 2)
  if (low.length >= 3) yield { id: 'low', title: 'Son günler ağır geçmiş', text: 'Aklında dönen bir cümle varsa onu birlikte tartalım.', button: 'Düşünceyi tart', page: 'thought' }

  const checks = ofKind(records, 'check')
  for (const h of ofKind(records, 'habit') as Habit[]) {
    if (h.archived) continue
    const { hint } = habitStats(h, checks, today)
    if (hint) {
      yield {
        id: `${hint}-${h.id}`, page: 'habit', target: h.id, button: 'Alışkanlığa bak',
        title: hint === 'shrink' ? `“${h.name}” için daha kolay bir yol?` : `“${h.name}” büyümeye hazır`,
        text: hint === 'shrink' ? 'Daha küçük bir hâl ya da günün başka bir anı işini kolaylaştırabilir.' : 'Küçük hâli artık kolay geliyor.',
      }
    }
  }

  const compass = ofKind(records, 'compass').filter((c) => c.done).map((c) => c.date).sort().at(-1)
  if (compass && compass <= addDays(today, -30)) yield { id: 'compass', title: 'Pusulana bakalı bir ay oldu', text: 'İki dakikada yeniden bak, neyin değiştiğini gör.', button: 'Pusulayı aç', page: 'compass' }

  // Each pattern found in the notes introduces itself once.
  const known = new Set(ofKind(records, 'seen').flatMap((s) => s.hidden).map((h) => h.text))
  const insight = insightsFor(entries, records).find((i) => !known.has(`insight-${i.id}`))
  if (insight) yield { id: `insight-${insight.id}`, title: 'Kayıtlarında bir ipucu var', text: insight.title, button: 'İpucuna bak', page: 'insights' }

  // One new corner of the app at a time, for someone who has settled in.
  const days = entries.length
  const asked = ofKind(records, 'seen').some((s) => s.hidden.some((h) => h.text === 'new-reminder'))
  if (!asked && entries.some(isStamped)) yield { id: 'new-reminder', title: 'Yarın sana hatırlatayım mı?', text: 'Sabah ve akşam için iki kısa uyarı kuralım.', button: 'Hatırlatıcı kur', page: 'reminder' }
  if (days >= 1 && !ofKind(records, 'habit').length) yield { id: 'new-habit', title: 'Bir tohum ekmeye ne dersin?', text: 'Adımının yanına iki dakikalık bir alışkanlık koy. Yaptıkça büyüsün.', button: 'Alışkanlık ek', page: 'habitForm' }
  if (days >= 2 && !currentFocus(ofKind(records, 'focus')) && !ofKind(records, 'mission').length) yield { id: 'new-trait', title: 'Hangi yanını güçlendirmek istersin?', text: 'Cesaret, sabır, odak… Birini seç, her seferinde küçük bir görevle çalış.', button: 'Özelliklere bak', page: 'traits' }
  // One chapter or walk is over and nothing has taken its place.
  const focuses = ofKind(records, 'focus'), walks = ofKind(records, 'course')
  if (focuses.length && !currentFocus(focuses)) yield { id: 'new-chapter', title: 'Sırada hangi yanın var?', text: 'Son bölümün tamam. Yeni bir özellik seç ya da aynısını bir adım ileri götür.', button: 'Özelliklere bak', page: 'traits' }
  if (walks.length && walks.every((c) => c.endedAt) && courses.some((c) => !walks.some((w) => w.course === c.id))) yield { id: 'new-walk', title: 'Yeni bir yolculuğa ne dersin?', text: 'Son yolculuğun bitti. Yedi yeni durak seni bekliyor.', button: 'Yolculuklara bak', page: 'courses' }
  if (days >= 4 && !ofKind(records, 'profile').length) yield { id: 'new-profile', title: 'Bir yıl sonraki sıradan bir günün nasıl?', text: 'Nereye gittiğini bilmek bugünkü adımı kolaylaştırır.', button: 'Yönümü yaz', page: 'profile' }
  if (days >= 5 && !ofKind(records, 'letter').length) yield { id: 'new-letter', title: '28 gün sonraki sana yaz', text: 'Kısa bir mektup. O gün gelene kadar mühürlü kalır.', button: 'Mektup yaz', page: 'letter' }
  if (days >= 6 && !ofKind(records, 'plan').length) yield { id: 'new-plan', title: 'Seni en çok zorlayan an hangisi?', text: 'O an için şimdiden küçük bir karar ver: eğer olursa, o zaman ne yapacaksın?', button: 'Plan yaz', page: 'plans', target: 'new' }
  if (days >= 7 && !ofKind(records, 'course').length) yield { id: 'new-course', title: 'Yedi duraklı bir yolculuk', text: 'Erteleme, öz güven, endişe… Birinde yürümek ister misin?', button: 'Yolculuklara bak', page: 'courses' }
  if (days >= 10 && !ofKind(records, 'compass').some((c) => c.done)) yield { id: 'new-compass', title: 'Hayatının bütününe bir bak', text: 'Hayatının on alanına puan ver. Hangisinin ilgi istediğini görmene yardım eder.', button: 'Pusulayı aç', page: 'compass' }
  if (days >= 12 && !ofKind(records, 'belief').length) yield { id: 'new-belief', title: 'Kendinle ilgili hangi cümle eskidi?', text: 'Eski cümlenin yanına yenisini yaz ve ona kanıt topla.', button: 'Cümleyi değiştir', page: 'beliefs' }
}
