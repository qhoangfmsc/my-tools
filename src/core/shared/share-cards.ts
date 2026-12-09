/**
 * Share card of each mini app: app name (start of the message), preview image and description.
 * Every shareable `kind` (same `kind` as when registering the handler at `lan.registerShare`) needs a row here
 * and an image `src/core/renderer/public/og-<kind>.jpg` (1200×675). The image goes in three places: the invite card in Chat room messages,
 * the card shown when pasting the link into a messaging app, and the mini app's room-picker window.
 */
export interface ShareCard {
  /** App name shown at the start of every share message ("Garden: …", as displayed in Vietnamese). */
  app: string
  /** Short description under the card title. */
  description: string
}

export const SHARE_CARDS = {
  /** Link into the chat room (belongs to no sharing mini app). */
  room: { app: 'Phòng chat', description: 'Chat cùng nhau, đọc truyện cùng nhau, chăm sóc vườn cây. Chỉ vào được khi bạn dùng chung mạng với máy chủ.' },
  garden: { app: 'Vườn cây', description: 'Ghé vườn cây, tưới nước và chăm cây giúp nhau. Chỉ mở được khi bạn dùng chung mạng với máy chủ.' },
  dream: { app: 'Nhật ký giấc mơ', description: 'Đọc truyện tranh dựng từ một giấc mơ. Chỉ mở được khi bạn dùng chung mạng với máy chủ.' }
} as const satisfies Record<string, ShareCard>

export type ShareKind = keyof typeof SHARE_CARDS

export const isShareKind = (kind: string): kind is ShareKind => Object.hasOwn(SHARE_CARDS, kind)

/** Path of the card image on the room's web server (and in the `public/` folder). */
export const shareImage = (kind: ShareKind): string => `/og-${kind}.jpg`

/** Card image of any `kind`; an unknown kind uses the chat room card. */
export const shareImageOf = (kind: string): string => shareImage(isShareKind(kind) ? kind : 'room')

/** Every share message starts with the mini app name, e.g. "<App name>: Come water it for me!". */
export const shareHeadline = (kind: ShareKind, text: string): string => `${SHARE_CARDS[kind].app}: ${text}`
