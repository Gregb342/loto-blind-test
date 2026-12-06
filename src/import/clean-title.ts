/**
 * Removes release mentions that players would never shout ("Remastered 2011",
 * "Radio Edit", "Official Video"…). Featurings and "Live" are kept on purpose:
 * the review table is where the user decides about them.
 */

/** Mentions that, in brackets, are always noise. */
const BRACKETED_NOISE = [
  /remaster(ed)?/i,
  /radio edit/i,
  /single version/i,
  /album version/i,
  /(mono|stereo)( version)?$/i,
  /official/i,
  /(music|lyrics?|lyric) video/i,
  /^(audio|video|lyrics?|paroles|visuali[sz]er|hd|hq|4k|explicit|clean)$/i,
  /clip officiel/i,
  /vid[ée]o officielle/i,
]

/** Same mentions after a " - " at the end of a Spotify title ("Song - Remastered 2011"). */
const DASH_SUFFIX_NOISE = [/remaster(ed)?/i, /radio edit/i, /single version/i, /album version/i, /^(mono|stereo)( version)?$/i]

const BRACKETED = /\s*[([]([^()[\]]*)[)\]]/g
const DASH_SUFFIX = /\s+[-–—]\s+([^-–—]+)$/

export function cleanTitle(title: string): string {
  let result = title.replace(BRACKETED, (whole, inner: string) =>
    BRACKETED_NOISE.some((re) => re.test(inner.trim())) ? '' : whole,
  )
  const suffix = DASH_SUFFIX.exec(result)
  if (suffix && DASH_SUFFIX_NOISE.some((re) => re.test(suffix[1].trim()))) {
    result = result.slice(0, suffix.index)
  }
  return result.replace(/\s{2,}/g, ' ').trim() || title.trim()
}
