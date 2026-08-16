# dsh-message-edit-plugin

为 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) Web 客户端提供「编辑已发送的 user 消息」功能的插件：把一条已发出的纯文本消息**回填到新的分支会话的输入框中**，修改后重新发送，实现"编辑并重发"。

> 插件逻辑全部运行在浏览器客户端（`src/index.ts` 的 host 侧为空实现），通过 `cordis.patch.yml` 挂载到 dsh profile。

## 功能特性

- **编辑并重发**：悬停已发送的纯文本 user 消息，点击 ✏️ 按钮，原文自动填入新会话的输入框，可修改后发送。
- **分支而非覆盖**：以被编辑消息之前最后一个完成的 turn 为断点 `fork` 出新会话；若编辑的是第一轮消息，则新建空白会话。原会话被归档，新会话插入原位置并沿用原标题。
- **不自动提交**：回填只写入输入框（draft），由你确认修改后再发送。
- **复制按钮**：一键复制消息文本（复制成功显示 ✓ 反馈）。
- **消息渲染**：以较低优先级（`priority: -10`）接管 `conversation.chat.node` 槽位中 `user` 节点的渲染，支持文本、图片画廊、附加内容块（JSON），并高亮 `@引用` / `/命令` 词元。
- **国际化**：`message-edit` 命名空间，内置简体中文与英文词典；错误信息按类别本地化展示。
- **样式自洽**：使用 dsh 的 CSS 变量（`--dsw-*`），适配悬停显示、移动端窄屏与 `prefers-reduced-motion`。

## 工作原理

1. 用户在会话中悬停一条**纯文本** user 消息（无图片、无附加块），点击"编辑并重新发送"。
2. `createMessageEditDraft`（`src/client/edit-flow.ts`）执行：
   - 校验源会话位于某个工作区内（否则报 `workspace` 错误）；
   - 向后翻页（`loadOlder`）定位目标消息之前最近的 turn 结束点；翻页停滞 3 次或超过 256 页则报 `history` 错误；
   - 找到断点 → `sessions.fork` 创建分支；目标消息在第一轮 → `connectWorkspace` 复用空白会话；
   - 若新会话输入框已有非空且不同的草稿则报 `draftConflict`，绝不覆盖用户未发送的内容；
   - 把原文写入新会话输入框（`setDraft`），不自动发送；
   - 新会话沿用源会话标题，`insertSessionBefore` 插入到源会话之前，`open` 新会话并 `archiveSession` 归档源会话；
   - 任一步失败都会回滚：重新打开源会话、归档已创建的分支，并抛出带稳定错误码的 `MessageEditError`。
3. 成功后 `focusComposer()` 把焦点移到新会话的输入框末尾，可直接修改并发送。

## 安装

### 方式一：npm 发布版（推荐，一条命令）

```bash
dsh plugin --profile web add dsh-message-edit-plugin
```

从 npm registry 安装：无需构建、无需 allowBuilds、无需本地 git，秒级完成。插件声明了 `dsh.bundle`，`dsh plugin` 安装后会自动把它加入 profile 的 `dsh.profile.bundles` 层，无需手改任何配置。

更新 / 卸载：

```bash
dsh plugin --profile web update dsh-message-edit-plugin
dsh plugin --profile web remove dsh-message-edit-plugin
```

### 方式二：GitHub 源码安装

```bash
dsh plugin --profile web add github:1204244136/dsh-message-edit-plugin
```

安装过程无需本地 git 或手动 clone：pnpm 自动拉取 GitHub 源码并构建。首次安装时 pnpm 会拦截插件的 `prepare` 构建脚本并打印一个 allow key（形如 `dsh-message-edit-plugin@https://codeload.github.com/...`）—— 把它加入 `~/.dsh/profiles/web/pnpm-workspace.yaml` 的 `allowBuilds` 后重新执行一次即可（注意：key 随 commit 变化，每次更新后需追加新 key）。

### 方式三：手动编辑 profile

在 `~/.dsh/profiles/web/package.json` 中同时添加依赖与 bundle 层，然后在 profile 目录执行 `pnpm install`：

```json
{
  "dependencies": {
    "dsh-message-edit-plugin": "^0.1.2"
  },
  "dsh": {
    "profile": {
      "bundles": ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app", "dsh-message-edit-plugin"]
    }
  }
}
```

插件自带的 `cordis.patch.yml` 会向 bundle 注入 `message-edit` 条目。

依赖（peer）：`@deepseek-ai/cordis`、`@deepseek-ai/dsh-client-locale`、`@deepseek-ai/dsh-client-runtime`、`@deepseek-ai/dsh-client-ui-*`（attachment / conversation / primitives / slots）、`react ^18.2`。

## 使用

- 悬停任意已发送的 user 消息 → 显示时间与操作按钮。
- **复制**：点击复制按钮拷贝文本。
- **编辑**：仅当消息为**纯文本**（无图片/附件/附加块）时显示 ✏️ 按钮；点击后进入"正在准备编辑"状态，成功即跳转新会话并聚焦输入框。
- 失败时在消息下方显示本地化错误提示（如"无法加载这条消息之前的完整历史"、"目标新会话中已有未发送内容"等）。

## 开发

环境要求：Node `^22.19.0 || >=24.0.0`，pnpm。

```bash
pnpm install      # 安装依赖（@deepseek-ai/* 来自 npm registry，0.1.0-rc.6 基线）
pnpm run typecheck   # tsc --noEmit 类型检查
pnpm run test        # vitest 单元测试（jsdom + @testing-library/react）
pnpm run build       # tsc 生成 .d.ts + tsdown 打包 lib/
pnpm run check       # typecheck + test + build 全量检查
pnpm pack            # 打 tgz（prepack 自动执行 check）
```

### 项目结构

```
src/
  index.ts                    # host 侧入口（空实现，功能全在客户端）
  dsh.d.ts                    # dsh 客户端运行时 / UI 包的本地类型声明
  client/
    index.tsx                 # 客户端入口：注册槽位、locale、样式
    edit-flow.ts              # 编辑流程：fork / 回填草稿 / 替换会话 / 错误码
    EditUserMessageView.tsx   # user 消息渲染 + 复制/编辑按钮
    locales.ts                # message-edit 命名空间（zh / en）
    styles.ts                 # 注入样式表（data-plugin 去重）
tests/                        # vitest 测试：注册、编辑流程、视图交互
cordis.patch.yml              # profile bundle 注入声明
tsdown.config.ts              # 双产物构建：host (esm/node) + client (cjs/browser)
```

### 产物与导出

- `lib/index.js` — host 包入口（`exports["."]`）
- `lib/client.js` — 浏览器包入口（`exports["./client"]`），tsdown 以 `window.__ModuleLoader__.load(...)` banner 打包，由 dsh 客户端模块系统加载。

## License

[MIT](./LICENSE)
