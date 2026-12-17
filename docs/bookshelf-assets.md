# 书架封面素材

14 册封面由内置 `image_gen` 生成，未调用 CLI；部署使用本地 JPEG，不依赖图片服务。书名与英文副标题由网页排版，图片本身不含文字。页面按主题图形放大展示，保留上部标题与底部信息空间。

最终文件均位于 `public/covers/`，按题库 ID 命名。生成的原图保留在生成工具目录；部署图片压缩为 600 × 900 JPEG。

## 生成提示词

每张图片使用以下公共提示词，再追加表格中的背景与主题。

```text
Use case: stylized-concept. Asset: minimalist flat front book cover artwork, portrait 2:3, full bleed, not a 3D mockup. The ENTIRE background is one flat solid color with only extremely subtle paper texture. Exactly ONE small geometric emblem centered at x=50%, y=62%, occupying at most 30% of canvas width and 18% of canvas height. Huge calm negative space: top 45% and bottom 20% completely empty for separately typeset title and footer. Refined restrained academic publisher series, clean precise flat graphic. No words, letters, numbers, logos, text, gradients, scenes, decorative objects, borders, shadows, extraneous lines or framing. Background:
```

| 文件 | 背景 | 主题提示词 |
| --- | --- | --- |
| `hot100.jpg` | `#152b36` | A single small vermilion square subdivided into a 3 by 3 grid, one tile offset slightly, suggesting algorithm puzzles. |
| `interview150.jpg` | `#eee6d7` | Two small overlapping cobalt rectangular question cards, a single simple check mark on the front card. |
| `offer.jpg` | `#d3ddcc` | One small deep pine rectangular open doorway with a single orange step leading into it. |
| `scenarios.jpg` | `#e8d8ca` | One small charcoal branching decision junction: a diamond connected to two circles by two short lines, one circle vermilion. |
| `system-design.jpg` | `#1c3349` | One small ivory three-layer stack of rectangular slabs, joined by a single fine vertical line. |
| `devops-sre.jpg` | `#17443e` | One small ivory infinity loop, one quarter of its stroke a muted lime accent. |
| `data-middleware.jpg` | `#eee5d4` | One small terracotta database cylinder made of three simple stacked discs. |
| `os-network.jpg` | `#292e4c` | One small pale blue outlined processor chip with four simple pins on each side, one orange square at its center. |
| `languages-frameworks.jpg` | `#25457c` | A single pair of large warm ivory curly braces, elegant and balanced, with one small muted yellow dot between. |
| `data-structures-algorithms.jpg` | `#c9dbe0` | One small navy binary tree of just seven round nodes joined by fine straight lines, root node vermilion. |
| `design-patterns.jpg` | `#303236` | One small modular arrangement of three interlocking ivory squares, one tiny muted orange inset square. |
| `algorithm-fasttrack.jpg` | `#d9a16d` | One small dark ink ascending staircase arrow composed of three crisp steps. |
| `frontend-engineering.jpg` | `#2e2640` | Two small overlapping ivory rectangular browser cards joined cleanly, with one tiny vermilion circle at the top-left corner of the front card. |
| `ai-llm-engineering.jpg` | `#dde3e0` | One small deep ink four-node diamond network joined by crisp thin lines, with one muted amber node at the center. |

完整追加格式：`<背景>. Emblem: <主题提示词>`。

## 交互参考

- https://ilovenanjing.live/：居中封面、侧面透视、滚轮切换。
- https://knowledgefxg.com/share/money/：书籍选择与翻阅入口。

参考交互结构，未使用上述网站的封面或其他图片资产。
