/** `message-edit` namespace dictionaries. */

/** Simplified Chinese dictionary. */
export const zh = {
  'action.copy': '复制',
  'action.copied': '已复制',
  'action.edit': '编辑并重新发送',
  'action.editing': '正在准备编辑',
  'error.history': '无法加载这条消息之前的完整历史',
  'error.workspace': '只有工作区内的会话能原位编辑',
  'error.draftConflict': '目标新会话中已有未发送内容',
  'error.session': '无法打开用于编辑的新会话',
  'error.replace': '无法用编辑版本替换当前会话',
  'error.generic': '无法创建编辑分支，请重试',
  'message.extraBlock': '附加内容块',
  'json.truncated': '… 已截断，共 {total} 字符',
  'image.label': '图片',
  'image.openOriginal': '查看原图',
  'image.openOriginalLabel': '{label}，点击查看原图',
  'image.loading': '图片加载中…',
  'image.loadFailed': '图片加载失败，点击重试',
  'image.preview': '原图预览',
  'image.closePreview': '关闭原图预览',
} satisfies Record<string, string>

/** Message-edit dictionary key. */
export type MessageEditKey = keyof typeof zh

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** Sent-message editing controls and fallback user-message rendering. */
    'message-edit': MessageEditKey
  }
}

/** English dictionary. */
export const en = {
  'action.copy': 'Copy',
  'action.copied': 'Copied',
  'action.edit': 'Edit and resend',
  'action.editing': 'Preparing editor',
  'error.history': 'Could not load the complete history before this message',
  'error.workspace': 'Only conversations in a workspace can be edited in place',
  'error.draftConflict': 'The target session already has an unsent draft',
  'error.session': 'Could not open a new session for editing',
  'error.replace': 'Could not replace the current conversation with the edited version',
  'error.generic': 'Could not create the edit branch. Try again',
  'message.extraBlock': 'Extra content block',
  'json.truncated': '… truncated, {total} characters total',
  'image.label': 'Image',
  'image.openOriginal': 'View original',
  'image.openOriginalLabel': '{label}, click to view original',
  'image.loading': 'Loading image…',
  'image.loadFailed': 'Image failed to load; click to retry',
  'image.preview': 'Original image preview',
  'image.closePreview': 'Close original image preview',
} satisfies Record<MessageEditKey, string>

/** Dictionary namespace owned by this plugin. */
export const NS = 'message-edit'
