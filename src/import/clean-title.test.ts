import { describe, expect, it } from 'vitest'
import { cleanTitle } from './clean-title'

describe('cleanTitle', () => {
  it.each([
    ['Bohemian Rhapsody - Remastered 2011', 'Bohemian Rhapsody'],
    ['Heroes - 2017 Remaster', 'Heroes'],
    ['Wonderwall (Remastered)', 'Wonderwall'],
    ['Smells Like Teen Spirit [2021 Remaster]', 'Smells Like Teen Spirit'],
    ['Get Lucky - Radio Edit', 'Get Lucky'],
    ['Let It Be - Single Version', 'Let It Be'],
    ['Help! - Mono', 'Help!'],
    ['Starlight (Official Video)', 'Starlight'],
    ['Alors on danse [Official Music Video]', 'Alors on danse'],
    ['Papaoutai (Clip officiel)', 'Papaoutai'],
    ['Blinding Lights (Lyrics)', 'Blinding Lights'],
    ['Formidable (Audio) (HD)', 'Formidable'],
  ])('cleans "%s"', (input, expected) => {
    expect(cleanTitle(input)).toBe(expected)
  })

  it.each([
    'Uptown Funk (feat. Bruno Mars)',
    'Hotel California - Live',
    'Hey Jude',
    'Twenty-One Pilots - Stressed Out',
    '(I Can\'t Get No) Satisfaction',
  ])('keeps "%s"', (input) => {
    expect(cleanTitle(input)).toBe(input)
  })

  it('never returns an empty title', () => {
    expect(cleanTitle('(Official Video)')).toBe('(Official Video)')
  })
})
