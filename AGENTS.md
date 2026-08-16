# AGENTS.md

本文件为在此仓库中工作的 AI 编码代理提供指导。

## 仓库概述

`dsh-message-edit-plugin` 是 DeepSeek Harness（dsh）Web 客户端的插件，提供「编辑已发送的 user 消息」功能：以被编辑消息之前最后一个完成的 turn 为断点 `fork` 出新会话，把原文回填到新会话输入框，修改后重新发送。插件逻辑全部运行在浏览器客户端（`src/client/`），host 侧入口（`src/index.ts`）为空实现。

## 开发命令

- `pnpm run typecheck` — TypeScript 类型检查（tsc --noEmit）
- `pnpm run test` — vitest 单元测试（jsdom + @testing-library/react）
- `pnpm run build` — 生成 .d.ts（tsc）并打包 `lib/`（tsdown）
- `pnpm run check` — typecheck + test + build 全量检查，**提交前必须通过**
- `pnpm pack` — 打包 tgz（prepack 自动执行 check）

## 提交规范

- **commit 信息必须使用中文**。
- 遵守 **Conventional Commits** 风格：`<type>(<scope>): <subject>`
- 常用 type：`feat`（新功能）、`fix`（修复）、`refactor`（重构）、`docs`（文档）、`test`（测试）、`chore`（杂项）、`build`（构建/依赖）
- subject 简洁描述本次变更（祈使句），例如：
  - `feat: 支持复制已发送消息的文本`
  - `fix: 修复首轮消息编辑时无法定位断点的问题`
  - `docs: 补充安装与开发说明`
- 提交前运行 `pnpm run check` 确保通过；不要提交生成产物（`node_modules/`、`lib/`、`*.tgz` 等已被 `.gitignore` 排除）。

## 目录结构

- `src/client/` — 客户端插件逻辑（槽位注册、编辑流程、视图、国际化、样式）
- `tests/` — vitest 测试与 stubs
- `cordis.patch.yml` — profile bundle 注入声明
