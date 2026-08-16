import type { ReactNode } from 'react'

function Icon({ name, className }: { name: string; className?: string }): ReactNode {
  return <span data-icon={name} className={className} />
}

export const IconCheckOutline16 = () => <Icon name="check" />
export const IconCopyOutline16 = () => <Icon name="copy" />
export const IconEditOutline16 = () => <Icon name="edit" />
export const IconLoadingOutline16 = ({ className }: { className?: string }) => (
  <Icon name="loading" {...className === undefined ? {} : { className }} />
)

export function Tooltip({ children }: { label: string; side: string; children: ReactNode }): ReactNode {
  return children
}

export function JsonBlock({ label }: {
  label: string
  payload: unknown
  truncatedLabel?(total: number): string
}): ReactNode {
  return <div>{label}</div>
}

export function MessageText({ text }: { text: string }): ReactNode {
  return <div>{text}</div>
}

export function writeClipboard(): Promise<boolean> {
  return Promise.resolve(true)
}
