import { toBackup } from './backup'
import { journalDay } from './dates'
import { getAllData, setLastBackup } from './db'

/** Opens the share sheet on a phone, or downloads on a computer. False if cancelled. */
export async function handOver(file: File): Promise<boolean> {
  const onPhone = window.matchMedia('(pointer: coarse)').matches
  if (onPhone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false
      throw e
    }
  } else {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
  }
  return true
}

/** Hands over a file with the whole journal and remembers when. False if cancelled. */
export async function backUpNow(now = new Date()): Promise<boolean> {
  const file = new File([JSON.stringify(toBackup(await getAllData(), now), null, 2)], `proof-yedek-${journalDay(now)}.json`, { type: 'application/json' })
  if (!(await handOver(file))) return false
  await setLastBackup(now.toISOString())
  return true
}
