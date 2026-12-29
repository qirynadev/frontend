/**
 * Erreur normalisée de la couche réseau.
 *
 * Aucun composant ne voit jamais une `FetchError` d'ofetch ni une réponse
 * Laravel brute : ils reçoivent toujours une `ApiError`, dont le `kind` suffit
 * à décider quoi afficher.
 */
export type ApiErrorKind =
  /** Impossible de joindre le serveur (DNS, coupure, CORS). */
  | 'network'
  /** Le serveur n'a pas répondu dans le délai imparti. */
  | 'timeout'
  /** 401 — session absente ou expirée. */
  | 'unauthorized'
  /** 403 — accès refusé (le back-office restreint l'accès par IP en recette). */
  | 'forbidden'
  /** 404 — ressource inexistante. */
  | 'notFound'
  /** 422 — validation refusée par Laravel. */
  | 'validation'
  /** 429 — trop de tentatives, ou envoi jugé trop rapide (anti-robots). */
  | 'rateLimited'
  /** 5xx. */
  | 'server'
  /** Tout le reste. */
  | 'unknown'

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status: number
  /** Erreurs de validation Laravel, indexées par champ. */
  readonly fieldErrors: Record<string, string[]>
  readonly path: string
  /**
   * Code métier stable, quand le back-office en fournit un à côté du message
   * (`level_test_required`, `no_language_order`...). `null` sinon : la plupart
   * des refus n'en portent pas.
   */
  readonly code: string | null

  constructor(options: {
    kind: ApiErrorKind
    status: number
    message: string
    path: string
    fieldErrors?: Record<string, string[]>
    code?: string | null
  }) {
    super(options.message)
    this.name = 'ApiError'
    this.kind = options.kind
    this.status = options.status
    this.path = options.path
    this.fieldErrors = options.fieldErrors ?? {}
    this.code = options.code ?? null
  }

  /** Vrai si réessayer a une chance d'aboutir. */
  get retryable(): boolean {
    return this.kind === 'network' || this.kind === 'timeout' || this.kind === 'server'
  }
}

/** Forme transportable d'une `ApiError` : un objet simple, sans classe ni pile d'appels. */
export interface ApiErrorPayload {
  kind: ApiErrorKind
  status: number
  message: string
  path: string
  fieldErrors: Record<string, string[]>
  code: string | null
}

/**
 * Réduit une `ApiError` à un objet simple, ou rend `false` si la valeur n'en
 * est pas une (convention des réducteurs de charge utile Nuxt).
 *
 * Nuxt transporte l'état du serveur au navigateur avec `devalue`, qui refuse
 * toute instance de classe : une `ApiError` gardée dans un store Pinia faisait
 * répondre 500 à la page entière (constaté le 2026-12-29). La pile d'appels
 * n'est volontairement pas transportée : elle révélerait des chemins serveur.
 */
export function reduceApiError(value: unknown): ApiErrorPayload | false {
  if (!(value instanceof ApiError)) return false
  const { kind, status, message, path, fieldErrors, code } = value
  return { kind, status, message, path, fieldErrors, code }
}

/** Opération inverse : rend une vraie `ApiError` (`instanceof` et `retryable` compris). */
export function reviveApiError(payload: ApiErrorPayload): ApiError {
  return new ApiError(payload)
}

function kindFromStatus(status: number): ApiErrorKind {
  if (status === 401) return 'unauthorized'
  if (status === 403) return 'forbidden'
  if (status === 404) return 'notFound'
  if (status === 422) return 'validation'
  if (status === 429) return 'rateLimited'
  if (status >= 500) return 'server'
  if (status === 0) return 'network'
  return 'unknown'
}

/**
 * `toApiError` sert deux appelants dont la forme d'erreur diffère :
 * - `createApiClient` (serveur, appelle l'API Laravel directement) reçoit la
 *   forme plate de Laravel — `{ status, message, errors }` ;
 * - `bffFetch` (client, appelle nos propres routes BFF) reçoit l'enveloppe
 *   H3/Nitro d'un `createError({ data })` — `{ statusCode, message, data: {
 *   message, errors } }` — où `errors` est **un niveau plus profond**, sous
 *   `data`, plutôt qu'à la racine.
 *
 * Sans ce déballage, une erreur de validation (422) traversant le BFF perdait
 * ses `fieldErrors` côté client : le formulaire retombait sur un message
 * générique au lieu de surligner le champ fautif (repéré en direct sur
 * l'inscription, 2026-08-30 — bug systémique, tous les écrans avec erreurs de
 * champ étaient concernés, pas seulement l'inscription).
 */
function unwrapErrorPayload(payload: unknown): Record<string, unknown> {
  if (typeof payload !== 'object' || payload === null) return {}
  const body = payload as Record<string, unknown>
  const nested = body.data
  return typeof nested === 'object' && nested !== null ? (nested as Record<string, unknown>) : body
}

/** Extrait le message le plus utile d'une réponse d'erreur Laravel. */
function extractMessage(payload: unknown, fallback: string): string {
  const body = unwrapErrorPayload(payload)
  if (Object.keys(body).length === 0) return fallback

  const errors = body.errors
  if (typeof errors === 'object' && errors !== null) {
    const first = Object.values(errors as Record<string, unknown>)[0]
    if (Array.isArray(first) && typeof first[0] === 'string') return first[0]
  }

  if (typeof body.message === 'string' && body.message !== '') return body.message
  if (typeof body.error === 'string' && body.error !== '') return body.error
  return fallback
}

function extractFieldErrors(payload: unknown): Record<string, string[]> {
  const body = unwrapErrorPayload(payload)
  const errors = body.errors
  if (typeof errors !== 'object' || errors === null) return {}

  const result: Record<string, string[]> = {}
  for (const [field, messages] of Object.entries(errors as Record<string, unknown>)) {
    if (Array.isArray(messages)) result[field] = messages.filter((m): m is string => typeof m === 'string')
  }
  return result
}

/** Code métier (`code`) d'une réponse d'erreur, à plat (Laravel) ou sous `data` (BFF). */
function extractCode(payload: unknown): string | null {
  const code = unwrapErrorPayload(payload).code
  return typeof code === 'string' && code !== '' ? code : null
}

/** Convertit n'importe quelle exception réseau en `ApiError`. */
export function toApiError(error: unknown, path: string): ApiError {
  if (error instanceof ApiError) return error

  const candidate = error as { status?: number; statusCode?: number; data?: unknown; message?: string; name?: string; cause?: unknown }
  const status = candidate?.status ?? candidate?.statusCode ?? 0

  // `AbortError` est ce que remonte ofetch quand le `timeout` se déclenche.
  const aborted = candidate?.name === 'AbortError' || (candidate?.cause as { name?: string } | undefined)?.name === 'TimeoutError'
  const kind: ApiErrorKind = aborted ? 'timeout' : kindFromStatus(status)

  return new ApiError({
    kind,
    status,
    path,
    message: extractMessage(candidate?.data, candidate?.message ?? 'Erreur réseau'),
    fieldErrors: extractFieldErrors(candidate?.data),
    code: extractCode(candidate?.data),
  })
}
