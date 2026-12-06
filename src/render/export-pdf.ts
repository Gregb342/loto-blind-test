import type { Card } from '../generator/types'
import boldUrl from './fonts/Inter_700Bold.ttf?url'
import regularUrl from './fonts/Inter_600SemiBold.ttf?url'
import { buildCardsPdf, type PdfOptions } from './pdf'

/** Browser entry point, loaded on demand: fetches the fonts and builds the PDF. */
export async function exportCardsPdf(cards: readonly Card[], options: PdfOptions): Promise<Blob> {
  const [regular, bold] = await Promise.all(
    [regularUrl, boldUrl].map(async (url) => {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`Police introuvable (${response.status})`)
      return response.arrayBuffer()
    }),
  )
  const bytes = await buildCardsPdf(cards, { regular, bold }, options)
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' })
}
