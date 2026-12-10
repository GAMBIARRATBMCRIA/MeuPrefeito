export interface ApiErrorDetail {
  field: string
  message: string
}

export class ApiError extends Error {
  status: number
  code: string
  details?: ApiErrorDetail[]

  constructor(status: number, code: string, message: string, details?: ApiErrorDetail[]) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1'
const ASSET_BASE = import.meta.env.VITE_ASSET_BASE || ''

let getToken: () => string | null = () => null
let onUnauthorized: () => void = () => {}

/** Liga o client à sessão (feito em store/session.ts para evitar import circular). */
export function configureClient(opts: { getToken: () => string | null; onUnauthorized: () => void }) {
  getToken = opts.getToken
  onUnauthorized = opts.onUnauthorized
}

interface RequestOptions {
  body?: unknown
  /** Envia o token, se houver. 401 com token enviado dispara onUnauthorized. */
  auth?: boolean
  form?: FormData
}

export async function request<T>(method: string, path: string, opts: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {}
  const token = opts.auth ? getToken() : null
  if (token) headers['Authorization'] = `Bearer ${token}`

  let body: BodyInit | undefined
  if (opts.form) {
    body = opts.form
  } else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(opts.body)
  }

  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, { method, headers, body })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Não foi possível conectar ao servidor.')
  }

  const text = await res.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    const err = (data as { error?: { code?: string; message?: string; details?: ApiErrorDetail[] } } | null)?.error
    if (res.status === 401 && token) onUnauthorized()
    throw new ApiError(res.status, err?.code ?? 'HTTP_ERROR', err?.message ?? 'Erro inesperado. Tente novamente.', err?.details)
  }

  return data as T
}

/** URL final de uma imagem: absoluta fica igual; /uploads/... recebe a origem configurada. */
export function assetUrl(path: string | null | undefined): string | null {
  if (!path) return null
  if (/^https?:\/\//i.test(path)) return path
  return `${ASSET_BASE}${path}`
}
