import fontkit from '@pdf-lib/fontkit'
import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib'
import type { Card } from '../generator/types'
import { CARD_STYLES, type CardStyle } from './card-style'
import { fitText } from './fit-text'

export interface PdfFonts {
  /** Bytes of the font used in the cells. */
  regular: ArrayBuffer | Uint8Array
  /** Bytes of the font used in the header. */
  bold: ArrayBuffer | Uint8Array
}

export interface PdfOptions {
  /** Header of each card. */
  title: string
  /** Colors of the cards, matching the look chosen on the site (Kermesse by default). */
  style?: CardStyle
}

const A4 = { width: 595.28, height: 841.89 }
const CARDS_PER_PAGE = 2
const MARGIN = 28
const CARD_GAP = 28
const HEADER_HEIGHT = 30
const CELL_PADDING = 6
/** Space between the rounded frame and the grid. */
const FRAME_PADDING = 10
const FRAME_RADIUS = 10
const INK = rgb(0.11, 0.11, 0.13)
const LINE = rgb(0.17, 0.17, 0.17)
const CUT_LINE = rgb(0.6, 0.6, 0.6)

/** Builds the cards PDF: A4 portrait, 2 cards per page, fonts embedded in full (pdf-lib subsetting drops glyphs of Inter). */
export async function buildCardsPdf(cards: readonly Card[], fonts: PdfFonts, options: PdfOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.registerFontkit(fontkit)
  doc.setTitle(options.title)
  doc.setCreator('Loto Blind Test')
  const regular = await doc.embedFont(fonts.regular, { subset: false })
  const bold = await doc.embedFont(fonts.bold, { subset: false })

  const style = options.style ?? CARD_STYLES.kermesse
  const slotHeight = (A4.height - 2 * MARGIN - (CARDS_PER_PAGE - 1) * CARD_GAP) / CARDS_PER_PAGE
  let page: PDFPage | undefined
  cards.forEach((card, index) => {
    const slot = index % CARDS_PER_PAGE
    if (slot === 0) page = doc.addPage([A4.width, A4.height])
    const top = A4.height - MARGIN - slot * (slotHeight + CARD_GAP)
    if (slot > 0) drawCutLine(page!, top + CARD_GAP / 2)
    drawCard(page!, card, { x: MARGIN, top, width: A4.width - 2 * MARGIN, height: slotHeight }, regular, bold, options.title, style)
  })
  return doc.save()
}

interface Box {
  x: number
  top: number
  width: number
  height: number
}

/** Dashed line across the page, between two cards, to cut along. */
function drawCutLine(page: PDFPage, y: number) {
  page.drawLine({
    start: { x: MARGIN / 2, y },
    end: { x: A4.width - MARGIN / 2, y },
    thickness: 0.75,
    color: CUT_LINE,
    dashArray: [6, 4],
  })
}

/** Rounded rectangle outline; pdf-lib's drawRectangle has no radius. */
function drawRoundedFrame(page: PDFPage, box: Box, color: CardStyle['frame']) {
  const { width: w, height: h } = box
  const r = FRAME_RADIUS
  const path =
    `M ${r} 0 H ${w - r} A ${r} ${r} 0 0 1 ${w} ${r} V ${h - r} A ${r} ${r} 0 0 1 ${w - r} ${h} ` +
    `H ${r} A ${r} ${r} 0 0 1 0 ${h - r} V ${r} A ${r} ${r} 0 0 1 ${r} 0 Z`
  // SVG paths are drawn downwards from (x, y): y is the top of the box.
  page.drawSvgPath(path, { x: box.x, y: box.top, borderColor: color, borderWidth: 2.5 })
}

function drawCard(page: PDFPage, card: Card, frame: Box, regular: PDFFont, bold: PDFFont, title: string, style: CardStyle) {
  drawRoundedFrame(page, frame, style.frame)
  const box: Box = {
    x: frame.x + FRAME_PADDING,
    top: frame.top - FRAME_PADDING,
    width: frame.width - 2 * FRAME_PADDING,
    height: frame.height - 2 * FRAME_PADDING,
  }
  // Header: occasion title on the left, card number on the right.
  const headerBaseline = box.top - HEADER_HEIGHT + 10
  page.drawText(title.toLocaleUpperCase('fr-FR'), { x: box.x, y: headerBaseline, size: 17, font: bold, color: style.title })
  const numberText = `Carton n° ${card.number}`
  const numberSize = 13
  page.drawText(numberText, {
    x: box.x + box.width - bold.widthOfTextAtSize(numberText, numberSize),
    y: headerBaseline,
    size: numberSize,
    font: bold,
    color: INK,
  })

  const rows = card.rows.length
  const columns = card.rows[0]?.length ?? 0
  const gridTop = box.top - HEADER_HEIGHT
  const gridHeight = box.height - HEADER_HEIGHT
  const cellWidth = box.width / columns
  const cellHeight = gridHeight / rows

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const element = card.rows[r][c]
      const x = box.x + c * cellWidth
      const y = gridTop - (r + 1) * cellHeight
      page.drawRectangle({
        x,
        y,
        width: cellWidth,
        height: cellHeight,
        borderColor: LINE,
        borderWidth: 0.75,
        color: element ? undefined : style.empty,
      })
      if (!element) continue
      drawCellText(page, element.label, x, y, cellWidth, cellHeight, regular)
    }
  }
  page.drawRectangle({
    x: box.x,
    y: gridTop - gridHeight,
    width: box.width,
    height: gridHeight,
    borderColor: INK,
    borderWidth: 1.5,
  })
}

function drawCellText(page: PDFPage, label: string, x: number, y: number, width: number, height: number, font: PDFFont) {
  const lineHeight = 1.15
  const { fontSize, lines } = fitText(label, (text, size) => font.widthOfTextAtSize(text, size), {
    width: width - 2 * CELL_PADDING,
    height: height - 2 * CELL_PADDING,
    maxFontSize: 14,
    minFontSize: 6,
    lineHeight,
  })
  const blockHeight = lines.length * fontSize * lineHeight
  const blockTop = y + height / 2 + blockHeight / 2
  // Cap height of Inter is about 0.73 em: center each line on its own band.
  const capHeight = fontSize * 0.73
  lines.forEach((line, i) => {
    const bandCenter = blockTop - (i + 0.5) * fontSize * lineHeight
    page.drawText(line, {
      x: x + (width - font.widthOfTextAtSize(line, fontSize)) / 2,
      y: bandCenter - capHeight / 2,
      size: fontSize,
      font,
      color: INK,
    })
  })
}
