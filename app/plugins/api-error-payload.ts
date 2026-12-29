import type { ApiErrorPayload } from '~/core/http/errors'
import { ApiError, reduceApiError, reviveApiError } from '~/core/http/errors'

type NuxtErrorPayload = { message: string, statusCode: number, statusMessage?: string, data?: unknown, cause: ApiErrorPayload }

/**
 * Transport des `ApiError` du serveur au navigateur, dans la charge utile Nuxt.
 *
 * Deux chemins y mènent :
 *
 * - **un store Pinia** (`catalog.error`) : sans réducteur, `devalue` refuse
 *   l'instance et la page répond 500 au lieu de son affichage dégradé ;
 * - **`useAsyncData`**, qui enveloppe l'`ApiError` dans une `NuxtError`. Le
 *   réducteur de Nuxt ne garde pas `cause` : `usePageData` ne retrouvait plus
 *   l'erreur à l'hydratation, et l'affichage dégradé rendu par le serveur
 *   disparaissait aussitôt.
 *
 * `definePayloadPlugin` place ce plugin avant ceux de Nuxt. L'ordre compte :
 * le premier réducteur qui reconnaît une valeur l'emporte, le nôtre doit donc
 * passer avant celui de `NuxtError`.
 */
export default definePayloadPlugin(() => {
  definePayloadReducer('ApiError', reduceApiError)
  definePayloadReviver('ApiError', reviveApiError)

  definePayloadReducer('NuxtApiError', (value) => {
    if (!isNuxtError(value) || !(value.cause instanceof ApiError)) return false
    return { ...value.toJSON(), cause: reduceApiError(value.cause) }
  })
  definePayloadReviver('NuxtApiError', ({ cause, ...error }: NuxtErrorPayload) =>
    createError({ ...error, cause: reviveApiError(cause) }))
})
