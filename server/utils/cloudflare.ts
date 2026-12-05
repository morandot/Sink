import type { H3Event } from 'h3'
import type { Compilable } from 'kysely'
import { createError } from 'h3'

export async function useWAE(event: H3Event, query: Compilable) {
  const { cfAccountId, cfApiToken } = useRuntimeConfig(event)
  if (!cfAccountId || !cfApiToken)
    return { data: [] }

  const compiledQuery = compileAnalyticsQuery(query)

  if (import.meta.dev)
    console.info('useWAE', compiledQuery)

  try {
    return await $fetch(`https://api.cloudflare.com/client/v4/accounts/${cfAccountId}/analytics_engine/sql`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfApiToken}`,
      },
      body: compiledQuery,
      retry: 0,
      onResponseError({ response }) {
        console.error('WAE Error:', response.status, response._data)
      },
    })
  }
  catch {
    throw createError({
      status: 502,
      statusText: 'Analytics service unavailable',
    })
  }
}
