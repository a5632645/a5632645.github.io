# mana 个人网站维护指南

这是一个中文静态技术站，内容以音频 DSP、嵌入式开发和实验笔记为主。网站直接使用 UTF-8 HTML、CSS 和原生 JavaScript。日常编辑不需要安装前端依赖或构建整个网站。

开始前运行 `git status -sb`，区分已暂存和未暂存的改动。保留用户正在编辑的内容和暂存状态。按本次请求决定是否提交、推送或发布。入口、模板或构建方式变化时，同步更新本文件。

## 先找对文件

| 任务 | 编辑位置 | 注意事项 |
| --- | --- | --- |
| 写首页日志 | `index.html`、`assets/css/home.css` | 最新的 `article` 放在 News 分区开头，使用唯一、稳定的 `id` 和带 `datetime` 的日期。日志标题用 `h3`，详情链接放在正文。 |
| 改个人介绍和平台链接 | `about.html` | 介绍以已有项目和用户提供的信息为准。 |
| 改归档或推荐链接 | `archive.html`、`assets/css/archive.css` | 直接编辑各分区的单列表格。用 `tools/check.py` 核对收录情况。 |
| 改文章公共行为 | `assets/js/article.js`、`assets/js/main.js` | 前者加载样式、导航和按需依赖，后者处理章节目录、滚动定位和折叠等交互。 |
| 改图片查看器 | `assets/js/image-viewer.js`、`assets/css/image-viewer.css` | 首页直接引入，文章由 `article.js` 按需加载。普通正文图片和链接到原图的图片支持放大。在图片或其容器上加 `data-no-zoom` 可排除。 |

`home.html` 和 `catalog.html` 分别转到首页和归档。保留查询参数和锚点转发。`index.html` 还会把旧分类书签转到归档。保留 `groups-container`、`dsp-grid`、`mcu-grid`、`others-grid`、`goodthings-grid` 这些旧 ID。全站导航分布在首页、关于页、归档和文章脚本里。

## 新增或移动文章

1. 在 `dsp/`、`mcu/` 或 `misc/` 下按主题建目录，名称用小写短横线。复制 `tools/article.template.html` 为文章目录里的 `index.html`。图片、源码、音频和演示资源放在文章附近。
2. 调整 `article.js` 的相对路径。例如 `dsp/filters/example/index.html` 使用 `../../../assets/js/article.js`。脚本从自身路径推算站点根目录。注意 GitHub Pages 上的路径大小写。
3. 填写有意义的 `title`，用于浏览器标签页。正文没有 `h1` 时脚本自动生成。`h2` 只用于大分区，普通文章可从 `h3` 开始。目录从正文的 `h2` 至 `h5` 中选取实际出现的最高两级，次级缩进。当前章节用主题色竖线标记，长目录只滚动侧栏。文章的 `h1` 到 `h5` 都有复制链接的 # 按钮，重要章节手写稳定的 `id`，避免改标题后旧锚点失效。无需重复引入 `main.js`。
4. 代码用 `<pre><code class="language-c">...</code></pre>`，源码里的 `<` 和 `&` 分别写成 `&lt;`、`&amp;`，保留代码自身的缩进。首页和文章共用 `assets/js/code-blocks.js` 和 `assets/css/code-blocks.css`。`pre > code` 始终显示行号、语言标识和复制按钮，复制内容不含行号。纯输出、图示只用 `pre`，不显示工具栏。行内公式用 `\(...\)`，独立公式用 `\[...\]`。文章按内容从 CDN 加载高亮和 MathJax。首页使用原生 MathML。保留 DSP 合集的 Markdown、KaTeX 处理和各演示的专用脚本。
5. 在 `archive.html` 手动维护「文章」和「推荐链接」两个分区。「文章」下按音频、嵌入式、其他分组，使用 `h3`，每组紧跟一张单列表格，`aria-labelledby` 指向对应标题。「推荐链接」保留一张单列表格。每条占一行，链接和一句简要概括放在同一个 `td` 中。站内文章仅收录一次，源码、构建脚本和笔记文件暂不收录。首页日志独立维护。
6. 移动公开文章时，更新站内引用、图片、脚本、下载地址和动态加载路径。旧地址参照 `dsp/burg/burg.html` 保留跳转页，包含 canonical、保留查询参数及片段的跳转、meta refresh 和普通链接。合并文章时可参照 `mcu/troubleshooting/index.html`，用 `<main data-migration>` 提示旧章节的去向。目标章节需手写稳定的 ID。检查脚本会验证迁移链接，并跳过迁移提示页和 refresh 页的收录。

## 本地预览和归档

在仓库根目录运行，使用 Git 和 Python 3.9 或更新版本。

```powershell
python tools/check.py
python -m http.server 8000 --bind 127.0.0.1
```

打开 <http://127.0.0.1:8000/>。用本地 HTTP 测试资源请求和音频演示。仅双击 HTML 时，浏览器可能限制 fetch、WebAssembly 或 AudioWorklet。

- `python tools/check.py` 检查漏收、重复、多余条目、静态 HTML 中的本地资源路径、归档锚点和跳转页。外部网址和 JavaScript 动态请求需另行验证。脚本不会写入 HTML。
- 检查通过后仅更新 `assets/js/article-dates.js`。文章页显示该路径最近一次 Git 提交日期，缺少历史时用文件修改日期。归档由 `assets/js/archive.js` 自动插入首次发布日期，默认取 `git log --follow` 最早提交日期，未提交的文章留空。迁移或复制模板导致追溯有误时，核实并更新 `tools/check.py` 的 `FIRST_PUBLICATIONS`。推荐链接不显示日期。
- 检查范围包括 Git 跟踪文件和未被 Git 忽略的未跟踪文件，仅要求收录 HTML 文章。有意不收录的文件写入 `.archiveignore`，支持文件名、路径、通配符和结尾带斜杠的目录，例如 `/about.html`、`vendor/`。隐藏路径和符号链接默认跳过。
- **归档排除规则只控制列表，不能保护文件隐私。** 发布工作流从 Git 提交打包站点。不要把凭据、私密笔记或不应公开的文件提交到仓库。

## 视觉与交互约定

- 颜色在 `assets/css/theme.css`，跟随系统深浅模式。公共字体和布局在 `base.css`，文章在 `article.css`，共用控件在 `components.css`。先复用已有变量和规则，页面特有样式留在对应页面。
- 保持单栏、简洁的技术日志排版。二级标题用整行蓝紫色直角色块和冷白色文字。三级标题带渐变底线，四级标题前置方块，五级标题用正文色粗体。相邻标题已有间距，避免重复插入 `hr`。
- `tools/style-preview.html` 可预览标题、提示块、公式、代码、表格和控件。提示块使用 `<aside class="callout note"><strong>提示</strong><p>内容</p></aside>`，另有 `warning` 和 `example` 两种。
- 表格使用浅色行分隔线，避免 `border="1"`。协议字段需要整行保留、仅最后一列说明换行时，参考 `mcu/usb/index.html` 的 `request-table`。宽内容只在局部横向滚动。
- 保留 MathJax 辅助阅读节点的尺寸限制，防止公式下方出现可滚动的空白。Canvas 需自行响应配色变化。不要通过重写正文 HTML 来包装内容，以免丢失事件监听、音频状态或画布。

## 验证和发布

按改动范围选择检查，并在交付时说明未验证的项目。

- 运行 `git diff --check`，已暂存的改动另用 `git diff --cached --check`。如安装了 Node，可用 `node --check assets/js/article.js` 检查脚本语法。
- 改公共样式或导航后，检查 320 至 360 像素窄屏和桌面宽度的深浅模式。确认页面无整体横向溢出、目录可折叠、锚点未被吸顶栏遮住。测试 `home.html#biquad-response` 、`catalog.html#mcu-grid` 和 `index.html#dsp-grid`。
- 用 `dsp/filters/frequency-response/index.html` 验证公式、高亮和滑杆重绘，用 `mcu/usb/index.html` 验证宽表格，用 `mcu/calculator/index.html` 验证输入改变后结果更新。音频相关改动另检查工作线程、WASM 和实际播放。控件能显示不代表音频已验证。
- `.github/workflows/archive.yml` 在推送到 `main` 或手动触发时获取完整历史、检查归档并打包。部署任务要求仓库变量 `ARCHIVE_PAGES` 为字符串 `true`，并在 Pages 设置中使用 GitHub Actions。工作流生成的文章日期进入发布包，不会自动回写仓库。不要仅凭本地构建结果断言线上已更新。
