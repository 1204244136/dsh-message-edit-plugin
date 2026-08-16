import type { ReactNode } from 'react'

export interface ImageAttachmentRef {
  readonly attachmentId: string
  readonly width: number
  readonly height: number
  readonly name?: string
}

export interface MessageImageLabels {
  image: string
  open: string
  openNamed(label: string): string
  loading: string
  loadFailed: string
  lightbox: { dialog: string; close: string }
}

export function ImageGallery({ images }: {
  images: readonly { attachment: ImageAttachmentRef }[]
  load(attachment: ImageAttachmentRef): Promise<string>
  align: 'start' | 'end'
  labels: MessageImageLabels
}): ReactNode {
  return images.length === 0 ? null : <div data-testid="image-gallery" />
}
