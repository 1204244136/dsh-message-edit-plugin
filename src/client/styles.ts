const STYLE_ID = 'dsh-message-edit-plugin'

const CSS = `
.dsh-message-edit-row {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.dsh-message-edit-stack {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  min-width: 0;
  max-width: min(525px, 82%);
}

.dsh-message-edit-bubble {
  max-width: 100%;
  padding: 10px 16px;
  border-radius: 22px;
  background: var(--dsw-specific-bubble);
  color: var(--dsw-alias-label-primary);
  font-size: 16px;
  line-height: 24px;
  overflow-wrap: anywhere;
}

.dsh-message-edit-ref {
  display: inline-block;
  margin: 0 2px;
  padding: 0 8px;
  border-radius: 6px;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
  font-size: 0.85em;
  line-height: 1.6;
  white-space: nowrap;
  vertical-align: baseline;
}

.dsh-message-edit-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 28px;
}

.dsh-message-edit-time {
  padding-right: 12px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 14px;
  line-height: 24px;
  white-space: nowrap;
}

.dsh-message-edit-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 6px;
  border: none;
  border-radius: 28px;
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
}

.dsh-message-edit-action:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
}

.dsh-message-edit-action:focus-visible {
  outline: 1.5px solid var(--dsw-alias-button-info-fill);
  outline-offset: 2px;
}

.dsh-message-edit-action[aria-disabled='true'] {
  cursor: default;
  opacity: 0.45;
}

.dsh-message-edit-action[aria-disabled='true']:hover {
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
}

.dsh-message-edit-spinner {
  animation: dsh-message-edit-spin 800ms linear infinite;
}

.dsh-message-edit-error {
  max-width: min(525px, 82%);
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 18px;
  text-align: right;
}

@media (hover: hover) {
  [data-message-edit-hover-root] .dsh-message-edit-time {
    opacity: 0;
    transition: opacity 80ms ease;
  }

  [data-message-edit-hover-root]:hover .dsh-message-edit-time,
  [data-message-edit-hover-root]:focus-within .dsh-message-edit-time {
    opacity: 1;
  }
}

@media (max-width: 640px) {
  .dsh-message-edit-stack,
  .dsh-message-edit-error {
    max-width: 90%;
  }

  .dsh-message-edit-actions {
    gap: 6px;
  }

  .dsh-message-edit-time {
    padding-right: 6px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dsh-message-edit-spinner {
    animation: none;
  }
}

@keyframes dsh-message-edit-spin {
  to { transform: rotate(360deg); }
}
`

/** Install the plugin stylesheet and return its disposer. */
export function installStyles(): () => void {
  const existing = document.querySelector<HTMLStyleElement>(`style[data-plugin="${STYLE_ID}"]`)
  if (existing !== null) return () => {}
  const style = document.createElement('style')
  style.dataset.plugin = STYLE_ID
  style.textContent = CSS
  document.head.append(style)
  return () => { style.remove() }
}
