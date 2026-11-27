# knowcode · 一题一会

从算法到系统设计，选一本，练一题。

一个面向开发者的日常练习与面试复习网站。以书架组织习题册，支持顺序练习、按难度随机抽题，以及本地保存的代码和思路草稿。使用原生 HTML、CSS、JavaScript 构建，无后端、无外部服务依赖，可部署为纯静态站点。

## 习题册

目前提供 **12 本习题册、1004 个题目条目**。

| 习题册 | 题数 | 内容 |
| --- | ---: | --- |
| HOT 100 | 100 | LeetCode 热题 100，按官方题单顺序练习 |
| 面试经典 150 | 150 | 常见算法与数据结构题 |
| 剑指 Offer | 75 | 对应原 `-lcof` 题目，保留当前官方 LCR 编号和题干 |
| 场景实战 | 20 | 缓存、一致性、并发、故障排查等工程场景 |
| 系统设计 | 60 | 原有场景设计 20 题；基于 ByteByteGo Guides 与 liquidslr 笔记补充设计基础、分布式机制及专项系统设计 40 题 |
| DevOps / SRE | 61 | 交付、基础设施、排障，以及 SLO、可观测性、应急、容量和容灾 |
| 数据与中间件 | 80 | MySQL、Redis、Elasticsearch、Apache Kafka，各 20 题 |
| 操作系统与网络 | 60 | 操作系统、Linux 常用命令、计算机网络，各 20 题 |
| 语言与框架 | 138 | Java、Python、Go 基础与 Web 框架 90 题，Git、Docker、Maven、JDK、Go、uv 工具 36 题，Java 内存与 GC 排查 12 题 |
| 数据结构与算法 | 50 | 复杂度、线性结构、哈希、树与图、排序、双指针、动态规划、字符串及综合选型 |
| 设计模式 | 40 | 设计原则 5 题、GoF 23 种模式、模式比较与工程场景 12 题 |
| 算法题速通 | 170 | 数组 31、哈希表 16、链表 13、堆 7、栈 19、队列 6、二叉树 18、排序算法 10、搜索 9、分治 4、贪心 8、回溯 11、动态规划 18；附 110 类题型的识别信号、Java 模板与易错点 |

不同算法题库可能包含相同题目，条目总数不代表互不重复的题数。讨论题为本站原创整理，不标榜企业真题或未经验证的面试频率排名。

## 练习方式

「算法题速通」中的 53 道面试重点题在目录和题目标题旁显示 ★，悬停可看推荐理由。星标按经典考点和代表性整理，是编辑推荐的复习优先级，不是公司出题频率统计，也不是个人收藏；不改变题目顺序或随机抽题概率。其余习题册暂不显示。

同时收录于本站 HOT 100 题单的题目显示 🔥，与 ★ 独立、可并列。火焰标记在离线生成时按题目标识匹配 `public/data/questions.json`，不依赖运行时联网，也不改变排序或随机抽题权重。

当前已收录 HOT 100 中的 97 题。搜索、分治、贪心、回溯和动态规划各有独立分类；矩阵搜索与路径 DP 按算法归类，73 矩阵置零、54 螺旋矩阵、48 旋转图像暂留待纯矩阵分类。每题只有一个主要位置，既有 704、53、32、200、994 等题保留原分类，避免重复条目或迁移草稿；新章节笔记提示交叉复习。生成时会检查除这三题之外的 HOT 100 覆盖。

先选择习题册，再选择练习模式。

首页使用紧凑的 Cover Flow 书架：在封面区域滚动鼠标滚轮、横向拖动或触摸滑动即可切换，也支持左右方向键、Home / End。点击侧边封面先居中，点击中央封面打开习题册；首尾循环，返回书架保留本次选中位置，刷新恢复第一册。启用「减少动态效果」或使用键盘时即时切换。全站默认纯白浅色，右上角主题图标可切换纯黑深色并记住偏好；首页、模式页、练习页及代码 / 思路草稿同步切换，使用中性灰控件与边框。所有封面资源随静态构建发布，不依赖外部图片服务。

封面使用每册独立的主题图形，生成方式、文件清单与提示词见 [封面素材说明](docs/bookshelf-assets.md)。

练习页顶部可直接点击「书架」返回首页，也可以点击「选择模式」切换当前习题册的练习方式。离开页面前会保存当前草稿。

首页标题右侧的 `</>` 图标可直接打开独立编辑器（`#/editor`），悬浮提示「点击使用临时代码编辑器」，无需选题或加载题库。复用六种语言切换、语法高亮、自动缩进、Tab、格式化、复制、清空确认、自动保存、Ctrl/⌘+S、深浅配色和全屏功能；JavaScript、TypeScript、Java 可格式化，其他语言暂不支持格式化。每种语言保留一份临时草稿，初始为空白，保存到独立的 `knowcode:scratchpad:v1`，不影响题目草稿与题库语言偏好；配色与练习页共用。仅编辑，不执行代码。

- **顺序练习**：通过目录、搜索和上一题／下一题导航；目录分类默认折叠，点击分类标题或使用 Enter／空格展开，可同时展开多个分类。切题保留展开状态，刷新或切换习题册后恢复折叠。搜索时自动展开匹配分类，清空搜索恢复之前的展开状态。同分类按简单 → 中等 → 困难排序，同难度保留原序。上一题／下一题仍沿用题单顺序，讨论题按主题编排。
- **随机练习**：直接开始抽题，在练习页切换全部、简单、中等或困难。HOT 100、面试经典 150、剑指 Offer、算法题速通、数据结构与算法支持「难度 × 分类」组合筛选，默认全部分类，分类沿用各册目录；没有匹配题目的选项禁选。更改筛选会开启新一轮并清空抽题历史，同一轮不重复，下一轮避免立即重复上一题。
- **知识点提示**：题目标签默认收起，点击「查看提示」展开，也可再次收起；切题或刷新后重新隐藏。
- **算法题速通**：每题含题干、示例、约束和 Java 初始代码，题干下方的「速通笔记」默认收起。展开可查看结构思路、识别信号、本题切入点、通用 Java 模板、复杂度与易错点、代表题和建议练习顺序；切题后重新收起。可按题号或题型（如「单调栈」「前缀和」）搜索，不展示未经验证的面试频率排名。
- **代码草稿**：支持 Java、JavaScript、TypeScript、Python、C++、Go，提供适配浅色 / 深色的基础语法高亮（关键词、字符串、注释、数字与常用内置类型）。换行自动沿用当前行缩进（保留空格或 Tab），Tab 插入四个空格，Shift+Tab 可移出编辑框。练习页按 Ctrl+S（Mac 也支持 ⌘+S）立即保存当前代码或思路草稿到此浏览器，不触发网页另存为；自动保存仍然保留。Java 提供初始模板，其他语言从空白开始；不会自动推断括号或语法块的额外缩进。高亮仅做词法着色，不提供语法检查。
- **思路草稿**：讨论题使用可换行的纯文本编辑框；纯问题题目不附答案或答题提纲。
- **编辑与保存**：支持复制、重置确认和本地自动保存；默认浅色，编辑器的配色选项与全站主题同步，手动切换后记住偏好。
- **全屏编辑**：编辑区右上角可切换页面全屏，点击同一按钮或按 Esc 退出；代码与思路草稿均支持，保留当前内容、选区和撤销历史。刷新或离开练习页后恢复普通布局。
- **移动端**：支持切换题目描述与编辑区，题目目录可折叠。

刷新会保留 URL 中的题库、模式、题目、难度与分类；随机队列不会持久化，刷新或重新进入随机练习会开启新一轮。未知分类回退到全部分类，链接中的组合没有题目时保留分类并回退到全部难度。讨论题难度是本站练习分级。

## 快速开始

需要 **Node.js 20 或更新版本**。日常开发和构建不需要安装 npm 依赖。

```sh
git clone git@github.com:abnerzhao/knowcode.git
cd knowcode
npm run dev
```

浏览器打开 [http://127.0.0.1:4173](http://127.0.0.1:4173)。请通过 HTTP 服务访问，不要直接双击 HTML 文件。

端口被占用时可以指定其他端口：

```sh
PORT=4174 npm run dev
```

## 检查与构建

```sh
npm test         # 题库完整性与核心逻辑测试
npm run check    # JavaScript 语法检查、测试、静态构建
npm run build    # 生成 dist/
npm run build:fasttrack # 修改速通大纲或补充题后，离线重新生成该册
npm run test:fasttrack-java # 可选：需 JDK 17+，编译模板并执行边界示例
npm run preview  # 预览 dist/，默认使用 4173 端口
```

构建只校验并复制仓库内的静态文件，不访问外部接口，也不会自动抓取题库。开发服务和预览服务默认使用相同端口，请避免同时启动，或通过 `PORT` 区分。

### 代码格式化

代码工具栏的「格式化」支持 Java、JavaScript、TypeScript；Python、Go、C++ 暂不支持，思路草稿不显示此按钮。采用四空格缩进，保留代码语义；语法不完整时提示失败，不改原文。可用 Ctrl / ⌘ + Z 撤销格式化，格式化后的草稿仍保存在本浏览器。

格式化器使用 [Prettier 浏览器版](https://prettier.io/docs/browser) 与 [Java 插件](https://github.com/jhipster/prettier-java)，资源随仓库分发，仅点击时在 Web Worker 中本地加载；代码不上传，不依赖 CDN 或后台服务。切题或继续输入会丢弃旧结果，单次超过 10 万字符或 15 秒时提示使用本地编辑器 / 重试。Java 的 WASM 解析器需要 CSP 的 `wasm-unsafe-eval`，不启用 JavaScript 的 `unsafe-eval`。

仅升级格式化器时需要安装开发依赖并重新生成静态资源（正常开发与构建不需要）：

```sh
npm ci --ignore-scripts
npm run vendor:formatter
npm run check
```

升级时一并提交 `package-lock.json`、`public/formatter/` 下的资源和许可证；`engine.js` 为手写适配层，不由生成脚本覆盖。

### 可选：浏览器回归

先在默认端口启动网站，再运行：

```sh
npm run test:browser
npm run test:formatter-browser  # 格式化器与部署 CSP 的专项检查
```

该检查需要额外提供 Playwright 及浏览器环境，不是网站运行依赖。可以设置 `PLAYWRIGHT_MODULE` 指向本机已有 Playwright 的 `index.mjs`，设置 `BROWSER_CHANNEL=chrome` 使用已安装的 Chrome。

检查覆盖题库导航、随机抽题、草稿保存、配色切换、移动端布局、加载失败与浏览器存储不可用等情况；截图输出到被 Git 忽略的 `.cache/screenshots/`。

## 静态部署

仓库自带 `vercel.json`，已配置构建命令、输出目录和安全响应头。导入仓库时使用：

| 配置 | 值 |
| --- | --- |
| Root Directory | 仓库根目录 |
| Framework Preset | Other |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| 环境变量 | 不需要 |

也可以将 `dist/` 部署到其他静态 HTTP 服务。页面使用 hash 路由，不需要服务端处理题目路径；没有后端服务、数据库或登录系统。

## 数据与隐私

- 题目、示例图片和页面资源随项目提供，练习时无需访问外部题库接口；点击原题或参考链接后会访问对应网站。
- 草稿只存储在当前浏览器的 `localStorage` 中，按题库、题目和语言隔离，不上传、不跨设备同步。
- 配色偏好在所有习题册间共用，与草稿分开存储。
- 清理浏览器数据、切换浏览器或更换站点域名后，原草稿不会自动迁移；重要内容请自行复制备份。
- 存储不可用或空间不足时会显示提示，仍可继续练习。

## 功能边界

**这是复习和草稿工具，不是在线判题系统。**

代码编辑框不会编译或运行代码，没有隐藏测试用例与自动评分。“去验证”会打开对应力扣原题，需要自行选择语言并粘贴代码。自编算法题明确标识来源，提供 API 参考而非力扣判题入口，请自行验证示例与边界。讨论题不提供标准答案，也不会自动评价作答。

系统设计原有 20 题、DevOps / SRE 原有 36 题保留场景、示例和草稿提纲；两册各自新增的 40 题和 25 题，以及数据与中间件、操作系统与网络、语言与框架、数据结构与算法、设计模式五册，仅提供问题与空白草稿。数据结构与算法册侧重概念、正确性与选型，不是额外的在线编程题库。所有运维场景均用于文本推演，不要求在生产环境执行操作。

## 题库来源

### 算法题

- [LeetCode 热题 100](https://leetcode.cn/studyplan/top-100-liked/) → `public/data/questions.json`
- [LeetCode 面试经典 150](https://leetcode.cn/studyplan/top-interview-150/) → `public/data/interview150.json`
- [LeetCode Interview 75](https://leetcode.cn/studyplan/coding-interviews/) → `public/data/offer.json`

剑指 Offer 册使用原 `-lcof` 题目链接，不混入 Offer II。官网已更新的题目名称和内容以数据抓取时的版本为准，不是旧版书籍题干的原样存档。

JSON 保存每题来源、分类、顺序和数据更新时间；题目示意图保存在 `public/images/`。

### 工程与面试题

根据第一方技术资料及有注明来源的讨论主题重新编写，不转载整篇资料或答案。选题依据、技术版本和适用边界见：

- [场景实战与系统设计](docs/interview-sources.md)
- [系统设计补全来源](docs/system-design-expansion-sources.md)：对照 [ByteByteGo Guides](https://bytebytego.com/guides/) 和 [liquidslr/system-design-notes](https://github.com/liquidslr/system-design-notes) 原创编排。补充容量估算、接口与流量、存储、一致性、协调机制，以及爬虫、联想、地图、消息队列、对象存储、钱包与撮合等主题；不复制原文解法或图解。
- [DevOps / SRE 与日常工作](docs/devops-sre-sources.md)
- [数据与中间件](docs/data-middleware-sources.md)
- [操作系统与网络](docs/os-network-sources.md)
- [语言与框架](docs/language-framework-sources.md)：Java SE 17、Python 3.13、Go；Java Web 采用 Spring Framework 6.2 / Boot 3.5 / Security 6.5，Python Web 包含 Django 5.2 与 FastAPI，Go Web 包含 Gin 与 net/http。原有各语言 8 道基础、12 道核心考点及 10 道框架题保持不变；另含六组开发工具题（每组 6 道），以及 Java 17 HotSpot 内存与 GC 排查 12 题。均只提供问题，不附答案。
- [数据结构与算法、设计模式](docs/foundations-patterns-sources.md)：依据 Princeton 算法教材、MIT 课程、作者教材及 GoF 出版社资料整理；模式示例参考 Java 17、Python 3.13 与 Spring Framework 6.2。题目包含基础知识、适用条件、常见比较和工程取舍，不转载教材练习或答案。
- [算法题速通来源与适用边界](docs/algorithm-fasttrack-sources.md)：132 道题复用仓库内既有题干，27 道补充题依据官方接口与约束原创重述并配自构造示例，另有 11 道自编练习（A01：首个不重复元素 / 索引；S01–S10：十大排序）。共 170 题、110 类速通笔记为本站原创编排，不是官方题单。排序章节包含十大排序，注明各实现的稳定性和复杂度条件；归并、快速、堆排序关联力扣 912 作为延伸练习，不替代原题约束。通用模板不是每题可直接提交的答案，以本题切入点和边界说明为准。
- [五类算法技巧来源与边界](docs/algorithm-techniques-sources.md)：搜索、分治、贪心、回溯、动态规划新增 50 题，其中 30 题来自 HOT 100；48 题复用既有题面，47 全排列 II、40 组合总和 II 为原创重述。新增 23 个重点星标均有推荐理由。模板检查覆盖去重与现场恢复、整数溢出、拓扑判环、贪心边界、背包遍历方向和 Java 字符串操作成本。

### 更新题库

仅在需要更新算法数据时运行抓取脚本，正常启动和部署不需要执行：

```sh
npm run fetch:questions
npm run fetch:questions -- --bank=interview150
npm run fetch:questions -- --bank=offer
npm run fetch:questions -- --refresh
```

脚本依赖网络和 `curl`，复用 `.cache/`，支持断点续抓、有限重试；某册全部题目及图片成功后才替换该册正式数据。脚本只访问公开页面，不使用登录信息、不绕过验证码。抓取失败会明确报错，不生成虚构题目。

可通过 `LEETCODE_PROXY` 指定自己的 HTTP 代理；需要浏览器渲染时可使用 `--browser`，并按上述方式配置可选的 Playwright 环境。

讨论题直接维护本地 JSON 和来源笔记，不使用力扣抓取脚本：

- 每题使用稳定的 `slug` 和编号，避免使已有链接及草稿失效。
- 使用 `kind: discussion`、`references` 与 `answerTemplate`，每题 `source` 对应其参考来源之一。
- 纯问题使用 `format: questions-only`，`answerTemplate` 为空字符串；其他讨论题保留非空提纲。
- 新增习题册时同步更新目录、资源路由、来源和测试；提交前运行 `npm run check`。

## 项目结构

```text
index.html                  页面结构
styles.css                  练习页响应式布局与编辑区配色
bookshelf.css               首页立体书架与封面排版
src/
  app.js                    页面状态、编辑、存储与交互
  banks.js                  习题册目录与存储键
  core.js                   校验、筛选、随机队列与路由
  content.js                题干 HTML 白名单处理
  highlight.js              轻量语法高亮
  formatter.js              格式化任务与超时管理
  format-worker.js          后台线程格式化
public/
  formatter/                本地格式化器、WASM 与第三方许可
  data/                     12 个静态题库
  images/                   本地题目示意图
  favicon.svg               网站图标
docs/                       选题来源与核验记录
scripts/
  serve.mjs                 本地开发与预览
  build.mjs                 静态构建
  algorithm-fasttrack/      速通分类、模板与38道补充题的离线源数据
  build-algorithm-fasttrack.mjs  生成速通题库，不联网
  check-fasttrack-java.mjs   JDK 17 模板/骨架编译与边界检查
  fetch-questions.mjs        算法题库抓取
  browser-check.mjs          可选浏览器回归
tests/core.test.mjs          题库与核心逻辑测试
vercel.json                 静态部署配置
LICENSE                     项目代码许可证
```

## 许可与内容声明

项目代码采用 [MIT License](LICENSE)。第三方题目、题干、示例图片及引用资料的权利归各自权利人所有，不因本仓库的代码许可证而改变；相关第三方声明见 [THIRD_PARTY_LICENSES.txt](public/THIRD_PARTY_LICENSES.txt)。

本项目不是 LeetCode 或其他资料来源方的官方产品。公开部署或再分发第三方内容前，请确认相应使用权限。
