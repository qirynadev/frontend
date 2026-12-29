import { parse, stringify } from 'devalue'
import { createError as createH3Error } from 'h3'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { ApiError, reduceApiError, reviveApiError } from '~/core/http/errors'

/**
 * Passage d'une `ApiError` du serveur au navigateur.
 *
 * Nuxt sérialise la charge utile avec `devalue`, utilisé ici pour de vrai : c'est
 * lui qui faisait répondre 500 à toute page quand `/all-data` échouait
 * (`Cannot stringify arbitrary non-POJOs`, `.pinia.catalog.error`, 2026-12-29).
 */
type Handler = (value: any) => any

const reducers: Record<string, Handler> = {}
const revivers: Record<string, Handler> = {}

/** Même marquage que `createError` de Nuxt, par-dessus la même erreur H3. */
function createNuxtError(input: Parameters<typeof createH3Error>[0]) {
  return Object.defineProperty(createH3Error(input), '__nuxt_error', { value: true })
}
const isNuxtError = (value: unknown) => typeof value === 'object' && value !== null && '__nuxt_error' in value

const transport = (value: unknown) => parse(stringify(value, reducers), revivers)

const failure = () => new ApiError({
  kind: 'validation',
  status: 422,
  message: 'Le champ est requis.',
  path: '/all-data',
  fieldErrors: { email: ['Le champ est requis.'] },
  code: 'level_test_required',
})

beforeAll(async () => {
  vi.stubGlobal('definePayloadPlugin', (setup: () => void) => setup)
  vi.stubGlobal('definePayloadReducer', (name: string, fn: Handler) => { reducers[name] = fn })
  vi.stubGlobal('definePayloadReviver', (name: string, fn: Handler) => { revivers[name] = fn })
  vi.stubGlobal('isNuxtError', isNuxtError)
  vi.stubGlobal('createError', createNuxtError)

  const { default: setup } = await import('~/plugins/api-error-payload')
  ;(setup as unknown as () => void)()

  // Ceux de Nuxt (`revive-payload`), enregistrés après les nôtres comme en vrai.
  reducers.NuxtError = (value) => isNuxtError(value) && value.toJSON()
  revivers.NuxtError = (value) => createNuxtError(value)
})

afterAll(() => {
  vi.unstubAllGlobals()
})

describe('ApiError dans la charge utile', () => {
  it('reproduit la panne sans réducteur', () => {
    expect(() => stringify({ pinia: { catalog: { error: failure() } } })).toThrow(/non-POJOs/)
  })

  it('traverse un store Pinia et reste une vraie ApiError', () => {
    const { pinia } = transport({ pinia: { catalog: { catalog: null, status: 'error', error: failure() } } })
    const { error } = pinia.catalog

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      name: 'ApiError',
      kind: 'validation',
      status: 422,
      message: 'Le champ est requis.',
      path: '/all-data',
      fieldErrors: { email: ['Le champ est requis.'] },
      code: 'level_test_required',
    })
  })

  it('conserve le caractère réessayable', () => {
    const network = new ApiError({ kind: 'network', status: 0, message: 'fetch failed', path: '/catalog' })
    expect(transport(network).retryable).toBe(true)
    expect(transport(failure()).retryable).toBe(false)
  })

  it('ne transporte pas la pile d\'appels du serveur', () => {
    const error = failure()
    error.stack = 'ApiError\n    at /srv/qiryna/server/index.mjs:1:1'
    expect(stringify(error, reducers)).not.toContain('/srv/qiryna')
  })

  it('conserve la cause d\'une erreur useAsyncData, relue par usePageData', () => {
    const error = transport({ _errors: { home: createNuxtError(failure()) } })._errors.home

    expect(isNuxtError(error)).toBe(true)
    expect(error.statusCode).toBe(422)
    expect(error.cause).toBeInstanceOf(ApiError)
    expect(error.cause.kind).toBe('validation')
  })

  it('laisse à Nuxt les erreurs qui ne viennent pas de l\'API', () => {
    const payload = stringify(createNuxtError({ statusCode: 404, message: 'Introuvable' }), reducers)

    expect(payload).toContain('NuxtError')
    expect(payload).not.toContain('NuxtApiError')
    expect(parse(payload, revivers).statusCode).toBe(404)
  })
})

describe('reduceApiError et reviveApiError', () => {
  it('ignore tout ce qui n\'est pas une ApiError', () => {
    for (const value of [null, undefined, 'texte', 0, {}, new Error('autre')]) expect(reduceApiError(value)).toBe(false)
  })

  it('sont inverses l\'une de l\'autre', () => {
    const reduced = reduceApiError(failure())
    expect(reduced).not.toBe(false)
    if (reduced) expect(reduceApiError(reviveApiError(reduced))).toEqual(reduced)
  })
})
