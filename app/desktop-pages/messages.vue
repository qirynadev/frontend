<script setup lang="ts">
/**
 * Messages desktop — pas d’artboard Figma 1728.
 *
 * Cadre boxed + split liste / fil (au lieu de la bottom sheet mobile).
 * Mêmes données et mêmes actions que `pages/messages.vue`.
 */
import type { MessageAuthor, MessageThread } from '~/core/contracts/message'
import type { NotificationItem, NotificationList } from '~/core/contracts/notification'
import type { ApiError } from '~/core/http/errors'
import { NuxtLink } from '#components'

const props = defineProps<{
  threads: MessageThread[]
  notifications: NotificationList | null
  selected: MessageThread | null
  loading: boolean
  error?: ApiError | null
  onRetry?: () => void
  unreadTotal: number
  notificationsBadge: number
}>()

const activeTab = defineModel<'messages' | 'notification'>('activeTab', { required: true })
const notifPage = defineModel<number>('notifPage', { required: true })

const emit = defineEmits<{
  'select-thread': [entry: MessageThread]
  'select-notification': [item: NotificationItem]
}>()

const { t, d, locale } = useI18n()
const localePath = useLocalePath()

const ROLE_TAGS: Record<string, { key: string, tone: 'purple' | 'green' | 'orange' | 'pink' | 'violet' | 'blue' }> = {
  conseiller: { key: 'messages.tagAdvisor', tone: 'purple' },
  coach: { key: 'messages.tagAdvisor', tone: 'purple' },
  mentor: { key: 'messages.tagAdvisor', tone: 'purple' },
}
const tagClass: Record<string, string> = {
  purple: 'bg-paint-eef2f6 text-ink-4318ff',
  green: 'bg-paint-e2fbe9 text-ink-10b981',
  orange: 'bg-paint-fff3e0 text-ink-ff9800',
  pink: 'bg-paint-ffebee text-ink-e91e63',
  violet: 'bg-paint-ede7f6 text-ink-673ab7',
  blue: 'bg-paint-e3f2fd text-ink-2196f3',
}
function roleTag(role: string) {
  return ROLE_TAGS[role] ?? { key: 'messages.tagTeam', tone: 'violet' }
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''

  const now = new Date()
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString(locale.value, { hour: '2-digit', minute: '2-digit' })
  }

  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) return t('messages.yesterday')

  return d(date, 'short')
}

function avatarInitial(author: MessageAuthor): string {
  return author.name.trim().charAt(0).toUpperCase() || '?'
}

const notificationItems = computed(() => props.notifications?.items ?? [])
const notificationPages = computed(() => props.notifications?.totalPages ?? 1)
</script>

<template>
  <div class="desktop-boxed flex flex-col gap-24 pb-32 pt-32">
    <PageState
      :loading="loading"
      :error="error"
      :empty="false"
      :on-retry="onRetry"
    >
      <template #loading>
        <div class="flex flex-col gap-16">
          <QSkeleton variant="rect" :height="72" />
          <QSkeleton variant="rect" :height="52" />
          <QSkeleton variant="rect" :height="560" />
        </div>
      </template>

      <section>
        <h1 class="m-0 text-[30px] leading-36 font-bold tracking-[-0.6px] text-ink-151515">
          {{ $t('messages.title') }}
        </h1>
        <p class="m-0 mt-8 max-w-640 text-[16px] leading-24 font-normal text-ink-6b7280">
          {{ $t('messages.intro') }}
        </p>
      </section>

      <div
        class="flex h-52 w-full flex-row rounded-[12px] border border-line-d1d5db bg-paint-ffffff p-4"
        role="tablist"
        :aria-label="$t('messages.tabsLabel')"
      >
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'messages'"
          :class="[
            'relative flex h-full w-1/2 cursor-pointer items-center justify-center gap-8 rounded-[8px] border-0 text-[14px] leading-20 font-semibold',
            activeTab === 'messages' ? 'bg-paint-040c3d text-white' : 'bg-transparent text-ink-3f4254',
          ]"
          @click="activeTab = 'messages'"
        >
          <ThemeImg
            src="/img/icons/ic-msg-tab-chat.svg"
            alt=""
            width="14"
            height="13"
            :class="['block size-14 shrink-0 object-contain', activeTab === 'messages' ? '' : 'brightness-0']"
            loading="lazy"
            decoding="async" />
          <span>{{ $t('messages.tabMessages') }}</span>
          <span
            v-if="unreadTotal"
            class="absolute top-6 right-16 flex h-18 min-w-18 items-center justify-center rounded-full bg-paint-ff1b40 px-5 text-[11px] leading-18 font-semibold text-white"
          >{{ unreadTotal }}</span>
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'notification'"
          :class="[
            'relative flex h-full w-1/2 cursor-pointer items-center justify-center gap-8 rounded-[8px] border-0 text-[14px] leading-20 font-semibold',
            activeTab === 'notification' ? 'bg-paint-040c3d text-white' : 'bg-transparent text-ink-3f4254',
          ]"
          @click="activeTab = 'notification'"
        >
          <ThemeImg
            src="/img/icons/ic-msg-tab-bell.svg"
            alt=""
            width="16"
            height="16"
            :class="['block size-16 shrink-0 object-contain', activeTab === 'notification' ? 'brightness-0 invert' : '']"
            loading="lazy"
            decoding="async" />
          <span>{{ $t('messages.tabNotifications') }}</span>
          <span
            v-if="notificationsBadge"
            class="absolute top-6 right-16 flex h-18 min-w-18 items-center justify-center rounded-full bg-paint-ff1b40 px-5 text-[11px] leading-18 font-semibold text-white"
          >{{ notificationsBadge }}</span>
        </button>
      </div>

      <div v-if="activeTab === 'messages'" class="flex flex-row items-stretch gap-24">
        <aside class="desktop-rail flex h-640 flex-col overflow-hidden rounded-[16px] border border-line-f3f4f6 bg-paint-ffffff shadow-[0_0_3px_rgba(0,0,0,0.12)]">
          <div v-if="threads.length" class="min-h-0 flex-1 overflow-y-auto">
            <button
              v-for="entry in threads"
              :key="entry.id"
              type="button"
              :class="[
                'flex w-full cursor-pointer items-start border-0 border-b border-line-f3f4f6 px-20 py-18 text-left last:border-b-0',
                selected?.id === entry.id ? 'bg-paint-fff5f6' : 'bg-transparent',
              ]"
              @click="emit('select-thread', entry)"
            >
              <div class="relative size-48 shrink-0 overflow-hidden rounded-full">
                <ThemeImg
                  v-if="entry.counterpart.avatar"
                  :src="entry.counterpart.avatar"
                  alt=""
                  width="48"
                  height="48"
                  class="block size-full rounded-full object-cover"
                  loading="lazy"
                  decoding="async" />
                <span
                  v-else
                  class="flex size-full items-center justify-center rounded-full bg-paint-efedfe text-[16px] font-semibold text-ink-4318ff"
                  aria-hidden="true"
                >{{ avatarInitial(entry.counterpart) }}</span>
                <span
                  v-if="entry.counterpart.online"
                  class="absolute right-0 bottom-0 size-12 rounded-full border-2 border-white bg-paint-22c55e"
                  aria-hidden="true"
                />
              </div>
              <div class="min-w-0 flex-1 pl-14">
                <div class="flex w-full min-w-0 items-center gap-8">
                  <h2 class="m-0 min-w-0 truncate text-[15px] leading-20 font-semibold text-ink-151515">
                    {{ entry.counterpart.name }}
                  </h2>
                  <span
                    :class="[
                      'shrink-0 rounded-md px-6 py-2 text-[9px] leading-[13.5px] font-bold whitespace-nowrap',
                      tagClass[roleTag(entry.counterpart.role).tone],
                    ]"
                  >{{ $t(roleTag(entry.counterpart.role).key) }}</span>
                </div>
                <p class="m-0 mt-4 line-clamp-2 text-[13px] leading-18 text-ink-6b7280">
                  {{ entry.previewText }}
                </p>
              </div>
              <div class="ml-10 flex shrink-0 flex-col items-end gap-8">
                <time class="text-[12px] leading-16 font-medium whitespace-nowrap text-ink-9ca3af">
                  {{ formatRelativeTime(entry.lastMessageAt) }}
                </time>
                <span
                  v-if="entry.unreadCount > 0"
                  class="flex size-20 items-center justify-center rounded-full bg-paint-ff1b40 text-[11px] leading-15 font-bold text-white"
                  :aria-label="$t('messages.unreadCount', { count: entry.unreadCount })"
                >{{ entry.unreadCount }}</span>
              </div>
            </button>
          </div>
          <div v-else class="flex flex-1 flex-col items-center justify-center px-24 text-center">
            <p class="m-0 text-[16px] leading-24 font-semibold text-ink-151515">{{ $t('messages.noMessagesTitle') }}</p>
            <p class="m-0 mt-6 text-[14px] leading-20 text-ink-6b7280">{{ $t('messages.noMessagesDesc') }}</p>
          </div>
        </aside>

        <section class="flex h-640 min-w-0 flex-1 flex-col overflow-hidden rounded-[16px] border border-line-f3f4f6 bg-paint-ffffff shadow-[0_0_3px_rgba(0,0,0,0.12)]">
          <template v-if="selected">
            <header class="flex shrink-0 items-center gap-14 border-b border-line-f3f4f6 px-24 py-18">
              <div class="relative size-48 shrink-0 overflow-hidden rounded-full">
                <ThemeImg
                  v-if="selected.counterpart.avatar"
                  :src="selected.counterpart.avatar"
                  alt=""
                  width="48"
                  height="48"
                  class="block size-full rounded-full object-cover"
                  loading="lazy"
                  decoding="async" />
                <span
                  v-else
                  class="flex size-full items-center justify-center rounded-full bg-paint-efedfe text-[16px] font-semibold text-ink-4318ff"
                  aria-hidden="true"
                >{{ avatarInitial(selected.counterpart) }}</span>
              </div>
              <div class="min-w-0 flex-1">
                <p class="m-0 truncate text-[16px] leading-22 font-bold text-ink-151515">
                  {{ selected.counterpart.name }}
                </p>
                <div class="mt-4 flex items-center gap-8">
                  <span
                    :class="[
                      'shrink-0 rounded-md px-6 py-2 text-[9px] leading-[13.5px] font-bold whitespace-nowrap',
                      tagClass[roleTag(selected.counterpart.role).tone],
                    ]"
                  >{{ $t(roleTag(selected.counterpart.role).key) }}</span>
                  <time class="text-[12px] leading-16 font-medium text-ink-9ca3af">
                    {{ formatRelativeTime(selected.lastMessageAt) }}
                  </time>
                </div>
              </div>
            </header>

            <div class="min-h-0 flex-1 overflow-y-auto px-24 py-20">
              <div class="flex flex-col gap-12">
                <article
                  v-for="message in selected.messages"
                  :key="message.id"
                  :class="[
                    'max-w-[72%] rounded-[16px] px-16 py-14',
                    message.mine ? 'self-end rounded-tr-md bg-paint-fff1f2' : 'self-start rounded-tl-md bg-paint-f8f8fc',
                  ]"
                >
                  <p class="m-0 text-[14px] leading-22 font-normal whitespace-pre-line text-ink-151515">
                    {{ message.text }}
                  </p>
                </article>
              </div>
            </div>

            <footer class="flex shrink-0 items-center justify-between gap-16 border-t border-line-f3f4f6 px-24 py-16">
              <p class="m-0 min-w-0 flex-1 text-[13px] leading-18 text-ink-6b7280">
                {{ $t('messages.replyNotice') }}
              </p>
              <NuxtLink
                :to="localePath('/reglages/contact')"
                class="flex shrink-0 items-center justify-center rounded-[12px] bg-paint-ff1b40 px-20 py-12 text-[14px] leading-20 font-semibold text-white no-underline"
              >
                {{ $t('messages.replyCta') }}
              </NuxtLink>
            </footer>
          </template>

          <div v-else class="flex flex-1 flex-col items-center justify-center px-40 text-center">
            <p class="m-0 text-[18px] leading-24 font-semibold text-ink-151515">{{ $t('desktop.messages.emptyPane') }}</p>
            <p class="m-0 mt-8 max-w-360 text-[14px] leading-20 text-ink-6b7280">{{ $t('desktop.messages.emptyPaneDesc') }}</p>
            <NuxtLink
              :to="localePath('/reglages/contact')"
              class="mt-20 flex items-center justify-center rounded-[12px] bg-paint-ff1b40 px-20 py-12 text-[14px] leading-20 font-semibold text-white no-underline"
            >
              {{ $t('messages.replyCta') }}
            </NuxtLink>
          </div>
        </section>
      </div>

      <div v-else class="flex flex-col gap-16">
        <PushOptIn />

        <div class="overflow-hidden rounded-[16px] border border-line-f3f4f6 bg-paint-ffffff shadow-[0_0_3px_rgba(0,0,0,0.12)]">
          <template v-if="notificationItems.length">
            <button
              v-for="item in notificationItems"
              :key="item.id"
              type="button"
              class="flex w-full cursor-pointer items-start border-0 border-b border-line-f3f4f6 bg-transparent px-24 py-18 text-left last:border-b-0"
              @click="emit('select-notification', item)"
            >
              <span class="flex size-48 shrink-0 items-center justify-center overflow-hidden rounded-full bg-paint-efedfe">
                <QIcon name="ic-bell" :size="22" />
              </span>
              <div class="min-w-0 flex-1 px-16">
                <h2 class="m-0 truncate text-[15px] leading-20 font-semibold text-ink-151515">{{ item.title }}</h2>
                <p class="m-0 mt-4 line-clamp-2 text-[13px] leading-18 text-ink-6b7280">{{ item.body }}</p>
              </div>
              <div class="ml-10 flex shrink-0 flex-col items-end gap-8">
                <time class="text-[12px] leading-16 font-medium whitespace-nowrap text-ink-9ca3af">
                  {{ formatRelativeTime(item.createdAt) }}
                </time>
                <span
                  v-if="!item.read"
                  class="size-10 rounded-full bg-paint-ff1b40"
                  :aria-label="$t('messages.unread')"
                />
              </div>
            </button>
          </template>
          <div v-else class="px-24 py-40 text-center">
            <p class="m-0 text-[16px] leading-24 font-semibold text-ink-151515">{{ $t('messages.emptyTitle') }}</p>
            <p class="m-0 mt-6 text-[14px] leading-20 text-ink-6b7280">{{ $t('messages.emptyDesc') }}</p>
          </div>
        </div>

        <QPager
          v-if="notificationPages > 1"
          v-model:page="notifPage"
          :total="notificationPages"
          :aria-label="$t('messages.pagerLabel')"
        />
      </div>

      <aside class="flex min-h-86 items-center justify-between gap-16 overflow-hidden rounded-[16px] bg-paint-f8f8fc px-24 py-16">
        <div class="flex min-w-0 flex-1 items-start gap-16">
          <span class="size-44 shrink-0 overflow-hidden">
            <QIcon name="ic-msg-shield" :size="44" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="m-0 text-[16px] leading-20 font-bold text-ink-151515">{{ $t('messages.secureTitle') }}</p>
            <p class="m-0 mt-4 text-[13px] leading-18 font-normal text-ink-3f4254">{{ $t('messages.secureDesc') }}</p>
          </div>
        </div>
        <ThemeImg
          src="/img/msg-secure-lock.webp"
          alt=""
          width="116"
          height="78"
          class="block h-78 w-116 shrink-0 object-contain"
          loading="lazy"
          decoding="async" />
      </aside>
    </PageState>
  </div>
</template>
