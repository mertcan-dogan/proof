import { useState } from 'react'
import { CourseIcon } from '../components/CourseIcon'
import { useCelebrate } from '../components/Celebrate'
import { Card, Page, Row } from '../components/Page'
import { Trail } from '../components/Trail'
import { Stamp } from '../components/Stamp'
import { Button, Field } from '../components/ui'
import { courseOf, courses } from '../content/courses'
import { formatDay } from '../lib/dates'
import { useNav } from '../lib/nav'
import { useStore } from '../lib/store'
import { useDraft } from '../lib/useDraft'
import { useToday } from '../lib/useToday'

export function Courses() {
  const store = useStore()
  const { open } = useNav()
  const runs = store.of('course')
  return (
    <Page title="Yolculuklar" lead="Yedi kısa durak. Her durakta bir fikir, yapacak tek bir şey ve bir satır yazı var.">
      <Card rows>
        <ul className="divide-y divide-rule">
          {courses.map((c) => {
            const run = runs.find((r) => r.course === c.id)
            return (
              <li key={c.id}>
                <Row
                  icon={<CourseIcon id={c.id} />} title={c.name}
                  note={!run ? c.about : run.endedAt ? 'Tamamladın' : `${run.days.length} / 7 durak`}
                  onClick={() => open('course', c.id)}
                />
              </li>
            )
          })}
        </ul>
      </Card>
    </Page>
  )
}

export function CoursePage({ id }: { id?: string }) {
  const store = useStore()
  const today = useToday()
  const celebrate = useCelebrate()
  const { open } = useNav()
  const [note, setNote] = useDraft(`course:${id}`, '')
  const [ahead, setAhead] = useState(false)
  const course = courseOf(id ?? '')
  if (!course) return <Page title="Bu yolculuk bulunamadı" />
  const run = store.of('course').find((r) => r.course === course.id)
  const done = run?.days ?? []
  const lesson = course.lessons[done.length]
  const rest = done.at(-1)?.date === today && !ahead

  const finish = () => {
    const days = [...done, { date: today, text: note.trim() }]
    const endedAt = days.length === course.lessons.length ? new Date().toISOString() : null
    if (run) store.patch(run, { days, endedAt })
    else store.add('course', { course: course.id, days, endedAt })
    setNote('')
    setAhead(false)
    void window.scrollTo(0, 0)
    celebrate({
      art: <Stamp number={days.length - 1} className="size-16 animate-press" />,
      title: endedAt ? 'Yolculuğu tamamladın' : `${days.length}. durak tamam`,
      text: endedAt ? course.name : 'Sıradaki durak seni bekliyor.',
    })
  }

  return (
    <Page title={course.name} lead={course.about} onBack={ahead ? () => setAhead(false) : undefined}>
      <div>
        <p className="text-soft">{done.length} / {course.lessons.length} durak</p>
        <Trail done={done.length} count={course.lessons.length} />
      </div>
      {lesson && (rest ? (
        <Card tone="wash">
          <h2 className="font-serif text-2xl">Bugünlük bu kadar yeter</h2>
          <p className="mt-1">Fikrin yerleşmesi için biraz zaman ver. Sıradaki durak: {lesson.title}</p>
          <Button kind="quiet" onClick={() => setAhead(true)}>Yine de devam et</Button>
        </Card>
      ) : (
        <Card key={done.length} className="animate-rise">
          <p className="text-soft">{done.length + 1}. durak</p>
          <h2 className="font-serif text-3xl leading-tight">{lesson.title}</h2>
          <p className="mt-3 text-lg leading-relaxed">{lesson.idea}</p>
          <div className="mt-5 rounded-xl bg-wash p-4">
            <p className="font-medium text-pen">Bugün dene</p>
            <p className="mt-1 font-serif text-xl leading-snug">{lesson.act}</p>
          </div>
          <div className="mt-6 space-y-5">
            <Field label={lesson.ask} lines={2} value={note} onChange={setNote} />
            <Button wide disabled={!note.trim()} onClick={finish}>Durağı tamamla</Button>
          </div>
        </Card>
      ))}
      {!lesson && (
        <Card tone="wash">
          <h2 className="font-serif text-2xl">Yolun sonu, alışkanlığın başı</h2>
          <p className="mt-1">Yazdıkların aşağıda. Sana en çok iyi gelen durağı bir alışkanlığa çevirebilirsin.</p>
          <Button kind="quiet" onClick={() => open('habitForm')}>Bir alışkanlık ek</Button>
        </Card>
      )}
      {done.length > 0 && (
        <Card>
          <h2 className="font-serif text-2xl">Yazdıkların</h2>
          <ol className="divide-y divide-rule">
            {done.map((d, i) => {
              const l = course.lessons[i]!
              return (
                <li key={i} className="py-4">
                  <details>
                    <summary className="min-h-11 cursor-pointer py-2 font-medium text-pen">{i + 1}. {l.title}</summary>
                    <p className="mt-2 text-soft">{l.idea}</p>
                    <p className="mt-2 text-soft">{l.act}</p>
                  </details>
                  <p className="mt-2 text-sm text-soft">{formatDay(d.date)}, {l.ask}</p>
                  <p className="font-serif text-lg break-words whitespace-pre-wrap">{d.text}</p>
                </li>
              )
            })}
          </ol>
        </Card>
      )}
    </Page>
  )
}
