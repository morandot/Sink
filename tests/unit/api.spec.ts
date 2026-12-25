import { apiFetch } from '../../src/lib/api'

function createResponse(status: number, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify({ message: 'Request failed' }), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  })
}

function stubBrowserGlobals() {
  const storage = {
    getItem: vi.fn(() => 'site-token'),
    setItem: vi.fn(),
    removeItem: vi.fn(),
  }
  const assign = vi.fn()
  vi.stubGlobal('localStorage', storage)
  vi.stubGlobal('window', {
    localStorage: storage,
    location: { origin: 'http://localhost', pathname: '/dashboard', assign },
  })
  return { storage, assign }
}

const authCases: [name: string, headers: Record<string, string>, expected: number][] = [
  ['Sink auth challenges', { 'www-authenticate': 'Bearer' }, 1],
  ['upstream 401 responses', {}, 0],
]

describe('apiFetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it.each(authCases)(
    'only clears the site token for %s',
    async (_name: string, headers: Record<string, string>, expected: number) => {
      const { storage, assign } = stubBrowserGlobals()
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(createResponse(401, headers)))

      await expect(apiFetch('/api/verify')).rejects.toMatchObject({ status: 401 })
      expect(storage.removeItem).toHaveBeenCalledTimes(expected)
      expect(assign).toHaveBeenCalledTimes(expected)
    },
  )

  it('keeps the site token when a request fails with a non-auth status', async () => {
    const { storage, assign } = stubBrowserGlobals()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(createResponse(502)))

    await expect(apiFetch('/api/analytics')).rejects.toMatchObject({ status: 502 })
    expect(storage.removeItem).not.toHaveBeenCalled()
    expect(assign).not.toHaveBeenCalled()
  })

  it('skips the auth redirect flow when skipAuthRedirect is set', async () => {
    const { storage, assign } = stubBrowserGlobals()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(createResponse(401, { 'www-authenticate': 'Bearer' })),
    )

    await expect(apiFetch('/api/verify', { skipAuthRedirect: true })).rejects.toMatchObject({
      status: 401,
    })
    expect(storage.removeItem).not.toHaveBeenCalled()
    expect(assign).not.toHaveBeenCalled()
  })
})
