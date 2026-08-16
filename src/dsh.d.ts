declare module '@deepseek-ai/dsh-client-runtime/client' {
  export type SessionId = string & { readonly __sessionId: unique symbol }
  export type WorkspaceId = string & { readonly __workspaceId: unique symbol }

  export interface ConversationSnapshot {
    readonly hasMore: boolean
    readonly nodes: readonly unknown[]
    readonly turnEnds: ReadonlyMap<number, number>
    readonly turnTimings: ReadonlyMap<number, unknown>
  }

  export interface SessionFace {
    getSnapshot(): ConversationSnapshot
    loadOlder(): Promise<void>
    rename(title: string): Promise<
      | { ok: true; value: { title: string; seq: number } }
      | { ok: false; error: { code: string; message: string } }
    >
  }

  export interface ClientContext {
    effect(installer: () => void | (() => void), label?: string): void
    locale: {
      register(namespace: string, dictionaries: Record<string, Record<string, string>>): () => void
    }
    slots: {
      inject(name: string, installer: () => void | (() => void)): void
      register<Props>(options: {
        name: string
        key: string
        priority?: number
        locale?: string
      }, component: import('react').ComponentType<Props> | ((props: Props) => import('react').ReactNode)): () => void
    }
    sessions: {
      list: {
        getSnapshot(): {
          readonly byId: Record<SessionId, { readonly title?: string }>
        }
      }
      binding(sessionId: SessionId): { readonly session: SessionFace } | undefined
      fork(options: {
        sessionId: SessionId
        atSeq?: number
        increaseTitle?: boolean
      }): Promise<SessionId>
      scope(sessionId: SessionId): object | undefined
      open(sessionId: SessionId): void
    }
    workspaces: {
      list: {
        getSnapshot(): {
          readonly items: readonly {
            readonly workspaceId: WorkspaceId
            readonly sessionIds: readonly SessionId[]
          }[]
        }
      }
      connectWorkspace(workspaceId: WorkspaceId): Promise<SessionId>
      insertSessionBefore(
        workspaceId: WorkspaceId,
        sessionId: SessionId,
        beforeSessionId?: SessionId,
      ): Promise<unknown>
      archiveSession(sessionId: SessionId): Promise<void>
    }
    conversation: {
      input: {
        for(context: object): {
          readonly state: { getSnapshot(): { readonly draft: string } }
          setDraft(text: string): void
        }
      }
    }
  }
}

declare module '@deepseek-ai/dsh-client-ui-slots' {
  export interface LocaleNamespaceMap {}
}

declare module '@deepseek-ai/dsh-client-locale/client' {}
declare module '@deepseek-ai/dsh-client-ui-conversation/client' {}

declare module '@deepseek-ai/dsh-client-ui-attachment' {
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

  export const ImageGallery: import('react').ComponentType<{
    images: readonly { attachment: ImageAttachmentRef }[]
    load(attachment: ImageAttachmentRef): Promise<string>
    align: 'start' | 'end'
    labels: MessageImageLabels
  }>
}

declare module '@deepseek-ai/dsh-client-ui-primitives' {
  interface IconProps { size?: number; className?: string }
  export const IconCheckOutline16: import('react').ComponentType<IconProps>
  export const IconCopyOutline16: import('react').ComponentType<IconProps>
  export const IconEditOutline16: import('react').ComponentType<IconProps>
  export const IconLoadingOutline16: import('react').ComponentType<IconProps>
  export const Tooltip: import('react').ComponentType<{
    label: string
    side: 'top' | 'bottom' | 'left' | 'right'
    children: import('react').ReactNode
  }>
  export const JsonBlock: import('react').ComponentType<{
    label: string
    payload: unknown
    truncatedLabel?(total: number): string
  }>
  export const MessageText: import('react').ComponentType<{ text: string }>
  export function writeClipboard(text: string): Promise<boolean>
}
