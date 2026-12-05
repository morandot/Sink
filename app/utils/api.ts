import type { NitroFetchOptions, NitroFetchRequest } from 'nitropack'
import { getAuthToken, removeAuthToken } from '@/utils/auth-token'

type APIOptions = Omit<NitroFetchOptions<NitroFetchRequest>, 'headers'> & {
  headers?: Record<string, string>
}

interface APIErrorResponse {
  headers?: {
    get?: (name: string) => string | null
  }
}

function isAuthFailure(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('status' in error) || error.status !== 401)
    return false

  const response = 'response' in error ? error.response as APIErrorResponse | undefined : undefined
  return response?.headers?.get?.('www-authenticate')?.toLowerCase() === 'bearer'
}

export function useAPI<T = unknown>(api: string, options?: APIOptions): Promise<T>
export async function useAPI(api: string, options?: APIOptions): Promise<unknown> {
  const { headers, ...fetchOptions } = options ?? {}
  const requestOptions: NitroFetchOptions<NitroFetchRequest> = {
    ...fetchOptions,
    headers: {
      'Authorization': `Bearer ${getAuthToken() ?? ''}`,
      'X-Requested-With': 'XMLHttpRequest',
      ...headers,
    },
  }

  try {
    return await $fetch(api, requestOptions)
  }
  catch (error: unknown) {
    if (isAuthFailure(error)) {
      removeAuthToken()
      if (import.meta.client && window.location.pathname !== '/dashboard/login')
        window.location.assign('/dashboard/login')
    }
    throw error
  }
}
