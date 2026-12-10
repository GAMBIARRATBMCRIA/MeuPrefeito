import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, assetUrl, configureClient, request } from './client'

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }))
  vi.stubGlobal('fetch', fn)
  return fn
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('request', () => {
  it('erro 422 com details vira ApiError com details', async () => {
    mockFetch(422, {
      error: { code: 'VALIDATION_ERROR', message: 'Dados inválidos.', details: [{ field: 'email', message: 'Invalid email' }] },
    })
    const err = (await request('POST', '/auth/register', { body: {} }).catch((e: unknown) => e)) as ApiError
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(422)
    expect(err.code).toBe('VALIDATION_ERROR')
    expect(err.message).toBe('Dados inválidos.')
    expect(err.details).toEqual([{ field: 'email', message: 'Invalid email' }])
  })

  it('401 numa requisição autenticada chama onUnauthorized', async () => {
    const onUnauthorized = vi.fn()
    configureClient({ getToken: () => 'tok', onUnauthorized })
    const fetchMock = mockFetch(401, { error: { code: 'UNAUTHORIZED', message: 'Token inválido ou expirado.' } })
    await request('GET', '/auth/me', { auth: true }).catch(() => {})
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer tok')
  })

  it('401 sem token (login errado) não chama onUnauthorized', async () => {
    const onUnauthorized = vi.fn()
    configureClient({ getToken: () => 'tok', onUnauthorized })
    mockFetch(401, { error: { code: 'INVALID_CREDENTIALS', message: 'Credenciais inválidas.' } })
    const err = (await request('POST', '/auth/login', { body: {} }).catch((e: unknown) => e)) as ApiError
    expect(err.message).toBe('Credenciais inválidas.')
    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  it('sucesso devolve o JSON', async () => {
    mockFetch(200, { status: 'ok' })
    await expect(request('GET', '/health')).resolves.toEqual({ status: 'ok' })
  })
})

describe('assetUrl', () => {
  it('vazio → null', () => {
    expect(assetUrl(null)).toBeNull()
    expect(assetUrl('')).toBeNull()
  })
  it('URL absoluta fica inalterada', () => {
    expect(assetUrl('https://exemplo.com/a.jpg')).toBe('https://exemplo.com/a.jpg')
  })
  it('caminho relativo recebe a base (vazia em dev)', () => {
    expect(assetUrl('/uploads/x.jpg')).toBe('/uploads/x.jpg')
  })
})
