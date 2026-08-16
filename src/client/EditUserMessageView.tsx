import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  ImageGallery, type ImageAttachmentRef, type MessageImageLabels,
} from '@deepseek-ai/dsh-client-ui-attachment'
import {
  IconCheckOutline16,
  IconCopyOutline16,
  IconEditOutline16,
  IconLoadingOutline16,
  JsonBlock,
  MessageText,
  Tooltip,
  writeClipboard,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { MessageEditError, type MessageEditErrorCode } from './edit-flow.ts'
import type { MessageEditKey } from './locales.ts'

/** Props supplied by the conversation Chat Node slot plus this component's edit callback. */
export interface EditUserMessageViewProps {
  node: {
    readonly data: { readonly content: readonly unknown[]; readonly seq: number; readonly time: number }
  }
  sessionId: import('@deepseek-ai/dsh-client-runtime/client').SessionId
  loadImage(attachment: ImageAttachmentRef): Promise<string>
  t(key: MessageEditKey, params?: Record<string, unknown>): string
  onEdit(text: string, messageSeq: number): Promise<void>
}

interface ContentParts {
  text: string
  images: { attachment: ImageAttachmentRef }[]
  rest: unknown[]
}

const ERROR_KEYS: Record<MessageEditErrorCode, MessageEditKey> = {
  history: 'error.history',
  workspace: 'error.workspace',
  draftConflict: 'error.draftConflict',
  session: 'error.session',
  replace: 'error.replace',
  generic: 'error.generic',
}

/** Split one user message into the three presentation categories. */
export function contentParts(content: readonly unknown[]): ContentParts {
  const texts: string[] = []
  const images: { attachment: ImageAttachmentRef }[] = []
  const rest: unknown[] = []
  for (const block of content) {
    const candidate = block as { type?: string; text?: string; attachment?: unknown }
    if (candidate.type === 'text' && typeof candidate.text === 'string') texts.push(candidate.text)
    else if (candidate.type === 'image' && candidate.attachment !== undefined) {
      images.push({ attachment: candidate.attachment as ImageAttachmentRef })
    } else rest.push(block)
  }
  return { text: texts.join(''), images, rest }
}

function projectUserText(text: string): ReactNode {
  const pattern = /(^|\s)([/@][\w-]+)(?=\s|$)/g
  const parts: ReactNode[] = []
  let cursor = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(text)) !== null) {
    const tokenStart = match.index + (match[1]?.length ?? 0)
    const label = match[2] ?? ''
    if (tokenStart > cursor) parts.push(<MessageText key={cursor} text={text.slice(cursor, tokenStart)} />)
    parts.push(<span key={tokenStart} className="dsh-message-edit-ref">{label}</span>)
    cursor = tokenStart + label.length
  }
  if (parts.length === 0) return <MessageText text={text} />
  if (cursor < text.length) parts.push(<MessageText key={cursor} text={text.slice(cursor)} />)
  return <>{parts}</>
}

function formatMessageTime(time: number): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(time))
}

function imageLabels(t: EditUserMessageViewProps['t']): MessageImageLabels {
  return {
    image: t('image.label'),
    open: t('image.openOriginal'),
    openNamed: label => t('image.openOriginalLabel', { label }),
    loading: t('image.loading'),
    loadFailed: t('image.loadFailed'),
    lightbox: {
      dialog: t('image.preview'),
      close: t('image.closePreview'),
    },
  }
}

/** User-message renderer that adds copy and text-only edit actions. */
export function EditUserMessageView({
  node,
  loadImage,
  onEdit,
  t,
}: EditUserMessageViewProps): ReactNode {
  const { text, images, rest } = useMemo(() => contentParts(node.data.content), [node.data.content])
  const [copied, setCopied] = useState(false)
  const [pending, setPending] = useState(false)
  const [errorKey, setErrorKey] = useState<MessageEditKey | null>(null)
  const copyPending = useRef(false)
  const copyTimer = useRef<number | null>(null)

  useEffect(() => () => {
    copyPending.current = false
    if (copyTimer.current !== null) clearTimeout(copyTimer.current)
  }, [])

  const copy = useCallback(() => {
    if (copied || copyPending.current) return
    copyPending.current = true
    void writeClipboard(text).then((ok) => {
      copyPending.current = false
      if (!ok) return
      setCopied(true)
      copyTimer.current = window.setTimeout(() => {
        copyTimer.current = null
        setCopied(false)
      }, 1000)
    })
  }, [copied, text])

  const editable = text !== '' && images.length === 0 && rest.length === 0
  const edit = useCallback(() => {
    if (!editable || pending) return
    setPending(true)
    setErrorKey(null)
    void onEdit(text, node.data.seq).catch((error: unknown) => {
      const code = error instanceof MessageEditError ? error.code : 'generic'
      setErrorKey(ERROR_KEYS[code])
      setPending(false)
    })
  }, [editable, node.data.seq, onEdit, pending, text])

  const showBubble = text !== '' || rest.length > 0
  return (
    <div className="dsh-message-edit-row" data-message-edit-hover-root>
      <div className="dsh-message-edit-stack">
        <ImageGallery images={images} load={loadImage} align="end" labels={imageLabels(t)} />
        {showBubble && (
          <div className="dsh-message-edit-bubble">
            {projectUserText(text)}
            {rest.map((block, index) => (
              <JsonBlock
                key={index}
                label={t('message.extraBlock')}
                payload={block}
                truncatedLabel={total => t('json.truncated', { total })}
              />
            ))}
          </div>
        )}
      </div>
      <div className="dsh-message-edit-actions">
        <span className="dsh-message-edit-time">{formatMessageTime(node.data.time)}</span>
        <Tooltip label={copied ? t('action.copied') : t('action.copy')} side="bottom">
          <button
            type="button"
            className="dsh-message-edit-action"
            aria-label={copied ? t('action.copied') : t('action.copy')}
            onClick={copy}
          >
            {copied ? <IconCheckOutline16 /> : <IconCopyOutline16 />}
          </button>
        </Tooltip>
        {editable && (
          <Tooltip label={pending ? t('action.editing') : t('action.edit')} side="bottom">
            <button
              type="button"
              className="dsh-message-edit-action"
              aria-label={pending ? t('action.editing') : t('action.edit')}
              aria-disabled={pending || undefined}
              onClick={pending ? undefined : edit}
            >
              {pending
                ? <IconLoadingOutline16 className="dsh-message-edit-spinner" />
                : <IconEditOutline16 />}
            </button>
          </Tooltip>
        )}
      </div>
      {errorKey !== null && (
        <div className="dsh-message-edit-error" role="status">{t(errorKey)}</div>
      )}
    </div>
  )
}
