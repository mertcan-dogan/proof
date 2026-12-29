import { addDays, type DayKey } from './dates'
import { stageOf } from './habits'
import { ofKind, type AnyRecord } from './records'
import { isStamped, proofOf } from './stamps'
import type { Entry, Goal } from './types'

export interface Badge { id: string; name: string; about: string; /** The same, before it is earned. */ todo: string; have: number; need: number }

const todos: Record<string, string> = {
  'muhur-1': 'İlk adımını at.',
  'muhur-7': 'Yedi ayrı gün adım at.',
  'muhur-28': '28 mühür topla.',
  'muhur-100': 'Yüz ayrı gün adım at.',
  'kanit-10': '10 kanıt yaz.',
  'kanit-50': '50 kanıt yaz.',
  'donus-1': 'Ara verirsen geri dön.',
  'donus-5': 'Beş kez geri dön.',
  'kucuk-10': 'Zor günlerde 10 kez küçük hâlini yap.',
  'plan-5': 'Engel çıkınca 5 kez planını uygula.',
  'tohum': 'Bir alışkanlığı ilk kez yap.',
  'cicek': 'Bir alışkanlığı 21 kez yap.',
  'kok': 'Bir alışkanlığı 66 kez yap.',
  'bahce': 'Üç alışkanlığına çiçek açtır.',
  'gorev-1': 'İlk karakter görevini yap.',
  'gorev-10': 'On karakter görevi yap.',
  'cesur-5': 'Beş cesur görev yap.',
  'bolum': 'Bir karakter bölümünü tamamla.',
  'terazi': 'İlk düşünceni tart.',
  'terazi-10': 'On düşünce tart.',
  'deney': 'Bir tahminini gerçekte sına.',
  'hikaye': 'Yeni hikâyene 10 kanıt topla.',
  'odak': 'Toplam 120 dakika odaklan.',
  'karar': 'Bir kararına dönüp bak.',
  'iyi-10': 'On gün iyi giden şeyleri yaz.',
  'yol': 'Bir yolculuğu tamamla.',
  'hedef': 'Bir hedefi tamamlayıp yenisine geç.',
  'gun-50': 'Elli ayrı günde kendin için bir şey yap.',
}

/** Days with any sign of effort: a stamp, a habit, a mission or something written. */
export function activeDays(entries: Entry[], records: AnyRecord[]): Set<DayKey> {
  const days = new Set(entries.filter(isStamped).map((e) => e.date))
  for (const r of records) {
    if (r.type === 'check' || r.type === 'session' || (r.type === 'mission' && r.done) || (r.type === 'thought' && r.done)) days.add(r.date)
    if (r.type === 'experiment' && r.done) days.add(r.date)
    if (r.type === 'decision' && r.made) days.add(r.date)
    if (r.type === 'decision' && r.lookedOn) days.add(r.lookedOn)
    if (r.type === 'good' && r.items.some((t) => t.trim())) days.add(r.date)
    if (r.type === 'plan') r.used.forEach((d) => days.add(d))
    if (r.type === 'belief') r.evidence.forEach((e) => days.add(e.date))
    if (r.type === 'course') r.days.forEach((d) => days.add(d.date))
  }
  return days
}

/** Times you came back after two or more quiet days. One break counts once, however much was paused. */
export function returnsOf(days: Set<DayKey>): number {
  const sorted = [...days].sort()
  return sorted.filter((d, i) => i > 0 && d > addDays(sorted[i - 1]!, 2)).length
}

/**
 * Worked out from what was done. None asks for days in a row, and one that has
 * been announced stays earned even if the notes behind it change.
 */
export function badgesFor(goals: Goal[], entries: Entry[], records: AnyRecord[]): Badge[] {
  const stamps = entries.filter(isStamped).length
  const proofs = entries.filter(proofOf).length
  const checks = ofKind(records, 'check')
  const habits = ofKind(records, 'habit')
  const best = Math.max(0, ...habits.map((h) => checks.filter((c) => c.habitId === h.id).length))
  const blooming = habits.filter((h) => stageOf(checks.filter((c) => c.habitId === h.id).length) >= 3).length
  const days = activeDays(entries, records)
  const back = returnsOf(new Set(entries.filter(isStamped).map((e) => e.date)))
  const missions = ofKind(records, 'mission').filter((m) => m.done)
  const thoughts = ofKind(records, 'thought').filter((t) => t.done).length
  const experiments = ofKind(records, 'experiment').filter((e) => e.done).length
  const evidence = ofKind(records, 'belief').reduce((n, b) => n + b.evidence.length, 0)
  const minutes = ofKind(records, 'session').reduce((n, s) => n + s.minutes, 0)
  const plans = entries.filter((e) => e.obstacleShowed && e.usedPlan).length + ofKind(records, 'plan').reduce((n, p) => n + p.used.length, 0)
  const tiny = checks.filter((c) => c.size === 'tiny').length + entries.filter((e) => e.did === 'partly').length
  const b = (id: string, name: string, about: string, have: number, need: number): Badge => ({ id, name, about, todo: todos[id]!, have: Math.min(have, need), need })
  return [
    b('muhur-1', 'İlk mühür', 'İlk adımını attın.', stamps, 1),
    b('muhur-7', 'Yedi mühür', 'Yedi ayrı gün adım attın.', stamps, 7),
    b('muhur-28', 'Dolu sayfa', '28 mühür topladın.', stamps, 28),
    b('muhur-100', 'Yüz mühür', 'Yüz ayrı gün adım attın.', stamps, 100),
    b('kanit-10', 'Kanıt dosyası', '10 kanıt yazdın.', proofs, 10),
    b('kanit-50', 'Kalın dosya', '50 kanıt yazdın.', proofs, 50),
    b('donus-1', 'Geri dönen', 'Ara verdikten sonra döndün.', back, 1),
    b('donus-5', 'Her seferinde', 'Beş kez geri döndün.', back, 5),
    b('kucuk-10', 'Küçük de sayılır', 'Zor günlerde 10 kez küçük hâlini yaptın.', tiny, 10),
    b('plan-5', 'Hazırlıklı', 'Engel çıkınca 5 kez planını uyguladın.', plans, 5),
    b('tohum', 'İlk filiz', 'Bir alışkanlığı ilk kez yaptın.', best, 1),
    b('cicek', 'İlk çiçek', 'Bir alışkanlığı 21 kez yaptın.', best, 21),
    b('kok', 'Kök saldı', 'Bir alışkanlığı 66 kez yaptın.', best, 66),
    b('bahce', 'Çiçekli bahçe', 'Üç alışkanlığın çiçek açtı.', blooming, 3),
    b('gorev-1', 'Sahaya çıktın', 'İlk karakter görevini yaptın.', missions.length, 1),
    b('gorev-10', 'On görev', 'On karakter görevi yaptın.', missions.length, 10),
    b('cesur-5', 'Cesur seçim', 'Beş cesur görev yaptın.', missions.filter((m) => m.level === 3).length, 5),
    b('bolum', 'Bir bölüm bitti', 'Bir karakter bölümünü tamamladın.', ofKind(records, 'focus').filter((f) => f.endedAt).length, 1),
    b('terazi', 'Terazi', 'İlk düşünceni tarttın.', thoughts, 1),
    b('terazi-10', 'Usta tartıcı', 'On düşünce tarttın.', thoughts, 10),
    b('deney', 'Deneyci', 'Bir tahminini gerçekte sınadın.', experiments, 1),
    b('hikaye', 'Yeni hikâye', 'Yeni hikâyene 10 kanıt topladın.', evidence, 10),
    b('odak', 'Derin su', 'Toplam 120 dakika odaklandın.', minutes, 120),
    b('karar', 'Karar sahibi', 'Bir kararına dönüp baktın.', ofKind(records, 'decision').filter((d) => d.done).length, 1),
    b('iyi-10', 'İyi gözlemci', 'On gün iyi giden şeyleri yazdın.', ofKind(records, 'good').filter((g) => g.items.some((t) => t.trim())).length, 10),
    b('yol', 'Yolcu', 'Bir yolculuğu tamamladın.', ofKind(records, 'course').filter((c) => c.endedAt).length, 1),
    b('hedef', 'Yeni sayfa', 'Bir hedefi tamamlayıp yenisine geçtin.', goals.filter((g) => g.status === 'archived').length, 1),
    b('gun-50', 'Elli iyi gün', 'Elli ayrı günde kendin için bir şey yaptın.', days.size, 50),
  ]
}

export const isEarned = (b: Badge, announced: string[] | null = null) => b.have >= b.need || !!announced?.includes(b.id)
export const earned = (badges: Badge[], announced: string[] | null = null) => badges.filter((b) => isEarned(b, announced))
