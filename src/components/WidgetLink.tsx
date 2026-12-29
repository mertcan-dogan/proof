import { useSyncExternalStore } from 'react'
import { keepNews, lastNews, onNews, saysAlready, widgetLink } from '../lib/widget'

/** On Today, for those who use the widget: appears when the widget is behind. */
export function WidgetLink({ news }: { news: string }) {
  const last = useSyncExternalStore(onNews, lastNews)
  if (last === null || saysAlready(last, news)) return null
  return (
    <a
      href={widgetLink(news)} onClick={() => keepNews(news)}
      className="my-4 flex min-h-12 items-center justify-center rounded-xl border border-edge font-medium text-pen transition-transform active:scale-[0.98]"
    >
      Widget’ı güncelle
    </a>
  )
}
