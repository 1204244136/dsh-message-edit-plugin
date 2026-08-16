import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { EditUserMessageViewProps } from '../src/client/EditUserMessageView.tsx'
import { EditUserMessageView } from '../src/client/EditUserMessageView.tsx'

function props(content: readonly unknown[], onEdit = vi.fn(async () => {})): EditUserMessageViewProps {
  return {
    node: {
      key: 'message-1',
      kind: 'user',
      id: 'message-1',
      target: 'chat',
      anchorSeq: 12,
      location: { kind: 'session' },
      visibility: 'visible',
      data: {
        kind: 'user',
        seq: 12,
        time: Date.UTC(2026, 0, 1, 12, 30),
        content,
        source: { kind: 'user' },
      },
    },
    loadImage: vi.fn(async () => 'data:image/png;base64,AA=='),
    onEdit,
    t: ((key: string) => key) as EditUserMessageViewProps['t'],
  } as unknown as EditUserMessageViewProps
}

describe('EditUserMessageView', () => {
  it('shows the edit action for a plain-text message with a session location', () => {
    const onEdit = vi.fn(async () => {})
    render(<EditUserMessageView {...props([{ type: 'text', text: 'hello' }], onEdit)} />)

    expect(screen.getByText('hello')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'action.edit' }))
    expect(onEdit).toHaveBeenCalledWith('hello', 12)
  })

  it.each([
    [[{ type: 'image', attachment: { attachmentId: 'a', width: 1, height: 1 } }]],
    [[{ type: 'other', value: 1 }]],
  ])('hides the edit action when the message is not plain text', (content) => {
    render(<EditUserMessageView {...props(content)} />)

    expect(screen.queryByRole('button', { name: 'action.edit' })).toBeNull()
  })

  it('keeps one edit request in flight', () => {
    let settle: (() => void) | undefined
    const onEdit = vi.fn(() => new Promise<void>((resolve) => { settle = resolve }))
    render(<EditUserMessageView {...props([{ type: 'text', text: 'hello' }], onEdit)} />)

    fireEvent.click(screen.getByRole('button', { name: 'action.edit' }))
    const pending = screen.getByRole('button', { name: 'action.editing' })
    fireEvent.click(pending)

    expect(onEdit).toHaveBeenCalledOnce()
    settle?.()
  })
})
