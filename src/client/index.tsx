/** Browser half of the sent-message editing plugin. */

import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import { EditUserMessageView, type EditUserMessageViewProps } from './EditUserMessageView.tsx'
import { createMessageEditDraft, focusComposer } from './edit-flow.ts'
import { en, NS, zh } from './locales.ts'
import { installStyles } from './styles.ts'

export { EditUserMessageView, contentParts } from './EditUserMessageView.tsx'
export {
  createMessageEditDraft,
  focusComposer,
  MessageEditError,
  type MessageEditErrorCode,
  type MessageEditRequest,
} from './edit-flow.ts'
export type { MessageEditKey } from './locales.ts'

/** Required client services. */
export const inject = ['slots', 'sessions', 'workspaces', 'conversation', 'locale']

/** Register the localized shadow renderer for ordinary user messages. */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'message-edit: dictionaries')
  ctx.effect(installStyles, 'message-edit: styles')

  const Renderer = (props: Omit<EditUserMessageViewProps, 'onEdit'>) => (
    <EditUserMessageView
      {...props}
      onEdit={async (text, messageSeq) => {
        await createMessageEditDraft(ctx, { sessionId: props.sessionId, messageSeq, text })
        focusComposer()
      }}
    />
  )

  ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({
    name: 'conversation.chat.node',
    key: 'user',
    priority: -10,
    locale: NS,
  }, Renderer))
}
