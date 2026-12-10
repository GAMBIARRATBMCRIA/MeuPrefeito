// Tipos escritos à mão a partir dos select/include dos services do backend.

export type Role = 'CITIZEN' | 'ADMIN'

export type OccurrenceStatus =
  | 'RECEBIDA'
  | 'EM_ANALISE'
  | 'EM_EXECUCAO'
  | 'AGUARDANDO_VALIDACAO'
  | 'VALIDADA'
  | 'CONTESTADA'

export type ValidationDecision = 'RESOLVIDO' | 'AINDA_EXISTE'

export interface User {
  id: string
  name: string
  email: string
  role: Role
  createdAt?: string
}

export interface AuthResponse {
  token: string
  user: User
}

export interface Category {
  id: string
  name: string
  slug: string
  description: string | null
}

/** Item de GET /occurrences, /admin/occurrences e /users/me/* */
export interface Occurrence {
  id: string
  title: string
  description: string
  categoryId: string
  imageUrl: string | null
  latitude: number | null
  longitude: number | null
  address: string | null
  neighborhood: string | null
  status: OccurrenceStatus
  reporterId: string
  createdAt: string
  updatedAt: string
  category: Category
  reporter?: { id: string; name: string }
  confirmationCount: number
}

export interface Resolution {
  id: string
  occurrenceId: string
  description: string
  evidenceImageUrl: string | null
  adminId: string
  createdAt: string
}

export interface Contestation {
  justification: string | null
  createdAt: string
  user: { id: string; name: string }
}

/** GET /occurrences/:id */
export interface OccurrenceDetail extends Occurrence {
  reporter: { id: string; name: string; email: string; role: Role }
  resolution: Resolution | null
  contestation: Contestation | null
}

export interface MapPoint {
  id: string
  title: string
  status: OccurrenceStatus
  latitude: number | null
  longitude: number | null
  neighborhood: string | null
  category: { slug: string }
}

export interface HistoryEntry {
  id: string
  occurrenceId: string
  previousStatus: OccurrenceStatus | null
  newStatus: OccurrenceStatus
  description: string | null
  changedById: string
  createdAt: string
  changedBy: { id: string; name: string; role: Role }
}

export interface ConfirmationSummary {
  count: number
  confirmedByMe: boolean
  users: { id: string; name: string }[]
}

export interface ValidationSummary {
  resolutionId: string | null
  totalVotes: number
  resolvidoCount: number
  aindaExisteCount: number
  threshold: number
  votedByMe: boolean
  myDecision: ValidationDecision | null
}

export interface MyConfirmation {
  id: string
  occurrenceId: string
  userId: string
  createdAt: string
  occurrence: Occurrence
}

export interface Paginated<T> {
  data: T[]
  pagination: { total: number; page: number; limit: number; totalPages: number }
}

export interface Dashboard {
  total: number
  byStatus: { status: OccurrenceStatus; count: number }[]
  byCategory: { category: Pick<Category, 'id' | 'name' | 'slug'>; count: number }[]
}

export interface ListParams {
  category?: string
  status?: string
  neighborhood?: string
  search?: string
  page?: number
  limit?: number
}

export interface CreateOccurrenceInput {
  title: string
  description: string
  categoryId: string
  imageUrl?: string
  latitude?: number
  longitude?: number
  address?: string
  neighborhood?: string
}
