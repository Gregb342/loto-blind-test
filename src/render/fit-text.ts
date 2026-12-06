/** Measures the width of a text at a given font size, in the caller's unit. */
export type MeasureText = (text: string, fontSize: number) => number

export interface FitOptions {
  width: number
  height: number
  maxFontSize: number
  minFontSize: number
  /** Line height as a ratio of the font size. */
  lineHeight?: number
}

export interface FittedText {
  fontSize: number
  lines: string[]
}

/**
 * Finds the largest font size at which the text, wrapped on words, fits the
 * box. A size that keeps every word whole is preferred; only when none fits
 * are words longer than the box cut. Shared by the screen preview and the
 * PDF, which only differ by their measuring function.
 */
export function fitText(text: string, measure: MeasureText, options: FitOptions): FittedText {
  const lineHeight = options.lineHeight ?? 1.15
  const step = 0.5
  const longestWord = (size: number) =>
    Math.max(
      0,
      ...text
        .split(/\s+/)
        .filter((w) => w !== '')
        .map((w) => measure(w, size)),
    )
  for (const allowCuts of [false, true]) {
    for (let size = options.maxFontSize; size >= options.minFontSize; size -= step) {
      if (!allowCuts && longestWord(size) > options.width) continue
      const lines = wrap(text, size, options.width, measure)
      if (lines.length * size * lineHeight <= options.height) return { fontSize: size, lines }
    }
  }
  const size = options.minFontSize
  return { fontSize: size, lines: wrap(text, size, options.width, measure) }
}

export function wrap(text: string, fontSize: number, width: number, measure: MeasureText): string[] {
  const words = text.split(/\s+/).filter((w) => w !== '')
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const candidate = current === '' ? word : `${current} ${word}`
    if (measure(candidate, fontSize) <= width) {
      current = candidate
      continue
    }
    if (current !== '') lines.push(current)
    current = word
    // A single word wider than the box is cut into pieces.
    while (measure(current, fontSize) > width && current.length > 1) {
      let cut = current.length - 1
      while (cut > 1 && measure(current.slice(0, cut), fontSize) > width) cut--
      lines.push(current.slice(0, cut))
      current = current.slice(cut)
    }
  }
  if (current !== '') lines.push(current)
  return lines
}
