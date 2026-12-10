import { describe, expect, it } from 'vitest'
import { truncateRows } from './tracks'

describe('truncateRows', () => {
  it('keeps the first rows in playlist order and returns the others', () => {
    const { kept, dropped } = truncateRows([1, 2, 3, 4, 5], 3)
    expect(kept).toEqual([1, 2, 3])
    expect(dropped).toEqual([4, 5])
  })

  it('drops nothing when the list fits', () => {
    expect(truncateRows([1, 2], 3)).toEqual({ kept: [1, 2], dropped: [] })
    expect(truncateRows([1, 2, 3], 3)).toEqual({ kept: [1, 2, 3], dropped: [] })
  })
})
