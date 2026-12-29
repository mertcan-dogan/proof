import { useState } from 'react'
import { keepNews, lastNews, saysAlready, widgetLink } from '../lib/widget'

/** On Today, for those who use the widget: appears when the widget is behind. */
export function WidgetLink({ news }: { news: string }) {
  const [last, setLast] = useState(lastNews)
  if (last === null || saysAlready(last, news)) return null
  return (
    <a
      href={widgetLink(news)} onClick={() => { keepNews(news); setLast(news) }}
      className="mt-4 flex min-h-12 items-center justify-center rounded-xl border border-edge font-medium text-pen transition-transform active:scale-[0.98]"
    >
      Widget’ı güncelle
    </a>
  )
}
