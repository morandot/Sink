import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAPI } from '../../app/utils/api'

const { removeAuthToken } = vi.hoisted(() => ({
  removeAuthToken: vi.fn(),
}))

vi.mock('@/utils/auth-token', () => ({
  getAuthToken: () => 'site-token',
  removeAuthToken,
}))

function createUnauthorized(headers: Record<string, string> = {}) {
  return {
    status: 401,
    response: {
      headers: new Headers(headers),
    },
  }
}

describe('useAPI', () => {
  beforeEach(() => {
    removeAuthToken.mockReset()
    vi.unstubAllGlobals()
  })

  it.each([
    ['Sink auth challenges', { 'www-authenticate': 'Bearer' }, 1],
    ['upstream 401 responses', {}, 0],
  ])('only clears the site token for %s', async (_name, headers, expected) => {
    const error = createUnauthorized(headers)
    vi.stubGlobal('$fetch', vi.fn().mockRejectedValue(error))

    await expect(useAPI('/api/verify')).rejects.toBe(error)
    expect(removeAuthToken).toHaveBeenCalledTimes(expected)
  })
})
