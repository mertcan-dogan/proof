import { useState } from 'react'
import { keepNews, lastNews, widgetLink } from '../lib/widget'

/** On Today, for those who use the widget: appears when the widget is behind. */
export function WidgetLink({ news }: { news: string }) {
  const [last, setLast] = useState(lastNews)
  if (last === null || last === news) return null
  return (
    <p className="mt-6 text-center">
      <a href={widgetLink(news)} onClick={() => { keepNews(news); setLast(news) }} className="inline-flex min-h-11 items-center font-medium text-pen underline underline-offset-4">
        Widget’ı güncelle
      </a>
    </p>
  )
}
