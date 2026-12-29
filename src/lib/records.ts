import type { DayKey } from './dates'
import {
  between, damaged, day, filled, flag, listOf, object, oneOf, orNull, shape, text, time, type Reader,
} from './read'

/**
 * Everything beyond goals, days and weekly reviews is a small record of one of
 * these kinds. The readers below both check backup files and define the types,
 * so the two can never disagree. Changing a kind needs a new backup format.
 */
const dated = listOf(shape({ date: day, text }))
const percent = orNull(between(0, 100))

const kinds = {
  /** A habit to build, or one to leave behind. */
  habit: shape({
    name: filled,
    kind: oneOf('build', 'quit'),
    /** The version that is possible even on the worst day. */
    tiny: text,
    /** What it follows ("dişimi fırçaladıktan sonra"), or what sets it off. */
    anchor: text,
    /** Weekdays, 0 for Monday. */
    days: listOf(between(0, 6)),
    /** Which half of the day it belongs to. */
    when: oneOf('any', 'morning', 'evening'),
    plant: between(0, 7),
    order: between(0, 1e6),
    archived: flag,
  }),
  /** One habit done on one day. */
  check: shape({ habitId: filled, size: oneOf('tiny', 'full') }),
  /** A trait being practised. */
  focus: shape({
    trait: filled, why: text, before: between(1, 10), after: orNull(between(1, 10)), learned: text, endedAt: orNull(time),
  }),
  /** One small real-life act that exercises a trait. */
  mission: shape({
    focusId: filled, trait: filled, text: filled, level: oneOf(1, 2, 3), done: flag, note: text,
    /** When and where. Missing in missions taken before it was asked. */
    when: (v) => (v === undefined ? '' : text(v)),
  }),
  /** A thought weighed against the evidence. */
  thought: shape({
    situation: text, thought: text, feelings: listOf(text), before: percent, traps: listOf(text), supports: text, against: text,
    balanced: text, after: percent, step: text, done: flag,
  }),
  /** A prediction tested in real life. */
  experiment: shape({
    belief: text, prediction: text, sure: percent, test: text, due: day, started: flag, result: text,
    verdict: orNull(oneOf('better', 'same', 'worse')), learned: text, done: flag,
  }),
  /** An old story about yourself, and the evidence for a truer one. */
  belief: shape({
    old: text, fresh: text, evidence: dated, ratings: listOf(shape({ date: day, value: between(0, 10) })), archived: flag,
  }),
  letter: shape({ text, openOn: day, sealed: flag, opened: flag }),
  /** How ten parts of life look today. */
  compass: shape({ scores: scoresReader, area: text, step: text, done: flag }),
  answer: shape({ question: filled, text }),
  /** A hard moment, and whether the tool helped. */
  moment: shape({ tool: filled, helped: orNull(flag), note: text }),
  /** Focused minutes. */
  session: shape({ label: text, minutes: between(1, 600) }),
  course: shape({ course: filled, days: dated, endedAt: orNull(time) }),
  /** The person being grown into. One record. */
  profile: shape({
    vision: text, values: listOf(text), rules: listOf(text),
    /** Written on a calm day, shown in a hard moment. */
    note: text,
  }),
  /** The one result aimed at in a week. Its date is that week's Monday. */
  target: shape({ goalId: filled, text: filled, done: flag }),
  /** Something to want later, so it doesn't pull at the goal of now. */
  dream: shape({ text: filled, why: text, done: flag }),
  /** A decision made ahead for a hard moment, and the days it was used. */
  plan: shape({ ifText: filled, thenText: filled, used: listOf(day) }),
  /** A choice, what was expected of it, and a look back. */
  decision: shape({
    question: text, options: text, choice: text, why: text, cost: text, expect: text, sure: percent, due: day, made: flag,
    result: text, outcome: orNull(oneOf('better', 'same', 'worse')), again: orNull(flag), learned: text, done: flag, lookedOn: orNull(day),
  }),
  /** Three things that went well. One record a day. */
  good: shape({ items: listOf(text) }),
  /** What the watch said about one day, by the id of each number. One record a day. */
  watch: shape({ values: numbersReader }),
  /** Which of the watch's numbers are shown, in what order and how. One record. */
  watchset: shape({
    /** On the page of today, and where. */
    card: flag, place: oneOf('top', 'bottom'),
    metrics: listOf(shape({
      id: filled, name: filled, unit: text, today: flag, big: flag,
      target: orNull(between(0, 1e7)), /** What the target is: a least or a most. */ aim: oneOf('least', 'most'),
      /** Offered to be ticked once the target is reached. */
      habitId: text,
    })),
  }),
  /** What has already been shown, so nothing is repeated. One record. */
  seen: shape({ badges: listOf(text), hidden: dated }),
}

function scoresReader(v: unknown): Record<string, number> {
  return Object.fromEntries(Object.entries(object(v)).map(([k, n]) => [k, between(1, 10)(n)]))
}

function numbersReader(v: unknown): Record<string, number> {
  return Object.fromEntries(Object.entries(object(v)).map(([k, n]) => [k, between(0, 1e7)(n)]))
}

export type Kind = keyof typeof kinds
export type Fields<K extends Kind> = ReturnType<(typeof kinds)[K]>
export interface Base { id: string; date: DayKey; createdAt: string; updatedAt: string }
export type RecordOf<K extends Kind> = Base & { type: K } & Fields<K>
export type AnyRecord = { [K in Kind]: RecordOf<K> }[Kind]

export const readRecord: Reader<AnyRecord> = (value) => {
  const v = object(value)
  const type = v.type as Kind
  if (typeof type !== 'string' || !Object.hasOwn(kinds, type)) damaged()
  return {
    ...shape({ id: filled, date: day, createdAt: time, updatedAt: time })(v),
    type,
    ...(kinds[type] as Reader<object>)(v),
  } as AnyRecord
}

export const ofKind = <K extends Kind>(all: AnyRecord[], kind: K) =>
  all.filter((r) => r.type === kind) as unknown as RecordOf<K>[]
