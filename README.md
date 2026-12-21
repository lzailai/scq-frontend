# scq-frontend（诗词曲 · 前端工程）

基于 uni-app 经典版（Vue3 + Vite）的「诗词曲」应用，覆盖「今日一诗 → 读诗 → 背诵 / 默写 → 搜索」核心链路，可编译到微信小程序与 H5 双端。

## 技术栈

- 框架：uni-app 经典版（Vue 3 编译模式）
- 构建：Vite 5.2.8
- 注音：pinyin-pro（批量注音）+ 上下文读音修正表
- 数据：本地静态 JSON
  - `src/data/poems.json`：430 首（84 首统编课本诗 + 346 首精选诗，含诗 / 词 / 曲；课本诗带 `tb:1`）
  - `src/data/readings.json`：读音修正表（40 条课本通行读音 + 10 条吟诵旧读）
  - `src/data/notes.json`：注释与赏析 178 条（释义 / 情感 / 背景 / 词语注释）
  - `src/data/poets.json`：诗人简介 96 位
- 存储：`uni.setStorageSync` 本地持久化（收藏 `scq_fav`、背会 `scq_recite`）

## 目录说明

```text
scq-frontend/
├── src/
│   ├── pages/                     # 页面（由 pages.json 注册，共 5 个）
│   │   ├── index/index.vue        # 首页「今日一诗」：日期选诗、换一首、学段筛选、统计、入口
│   │   ├── read/read.vue          # 读诗详情页：拼音开关、横排/竖排/田字格、折叠区、朗读、收藏、背会、背诵/默写、分享、上下首
│   │   ├── search/search.vue      # 搜索页：实时搜索、命中高亮（含作者）、结果去重、点结果进读页
│   │   ├── list/list.vue          # 诗单页（当前占位，待接入收藏 / 诗单）
│   │   └── mine/mine.vue          # 我的页（当前占位）
│   ├── components/
│   │   └── TabBar.vue             # 自绘底部导航：今日 / 诗单 / 搜索 / 我的（CSS 图标，无图片依赖）
│   ├── utils/
│   │   ├── pinyin.js              # 注音引擎：基础读音 → 上下文修正（课本/吟诵）、splitLines 按标点拆句
│   │   └── search.js              # 搜索引擎：诗名/作者/诗句打分排序 + 繁简归一 + 按「诗名|作者」去重
│   ├── data/
│   │   ├── poems.json             # 诗库 430 首：t 诗名 / a 作者 / d 朝代 / lines 诗句 / tb 课本标记 / stage 学段 / grade 年级 / type 诗|词|曲
│   │   ├── readings.json          # 读音修正表：textbook 40 条、recite 10 条
│   │   ├── notes.json             # 注释与赏析 178 条：yi 释义 / ci 词语 / bei 背景 / qing 鉴赏（静夜思、次北固山下、观沧海另含 ti 题目释义 / err 易错音 / sum 归纳 / map 导图 / source 出处 / k12 教材出处）
│   │   └── poets.json             # 诗人简介 96 位：d 朝代 / y 生卒 / zi 字号 / bio 生平
│   ├── static/logo.png            # 静态资源（印章 logo）
│   ├── pages.json                 # 路由与窗口配置：注册 5 个页面、全局导航栏
│   ├── manifest.json              # 应用配置：应用名「诗词曲」、微信 AppID、统计关闭
│   ├── App.vue                    # 应用入口（生命周期）
│   ├── main.js                    # Vue 实例入口
│   ├── uni.scss                   # 全局 SCSS 变量
│   └── shime-uni.d.ts             # uni-app 类型声明（模板自带）
├── index.html                     # H5 页面模板
├── vite.config.js                 # Vite 构建配置
├── package.json                   # 依赖与脚本（dev / build：h5、mp-weixin）
├── package-lock.json              # 依赖锁定
├── shims-uni.d.ts                 # 类型声明（根级）
├── dist/
│   ├── build/h5/                  # H5 构建产物（npm run build:h5）
│   └── build/mp-weixin/           # 微信小程序构建产物（npm run build:mp-weixin，导入微信开发者工具）
└── README.md
```

## 数据说明

- **今日一诗**只在 84 首课本诗中按本地日期确定性轮换，保证文本与读音质量；点「换一首」也只在课本诗内切换。
- **读音修正**采用「带上下文片段 + 方括号标记目标字」匹配，只有整段原样出现才修正，避免误伤同字。例如：
  - `少小离家` 的「少」→ shào（引擎默认 shǎo）
  - `朝辞白帝` 的「朝」→ zhāo（引擎默认 zhāo/zhāo 已验）
  - `石径斜` 的「斜」课本读 xié；开启「吟诵旧读」后读 xiá（叶音旧读）
- 读音修正表来自参考开源项目，改完 JSON 重新编译即可生效，无需改代码。

## 设置

底部导航第 5 项「设置」（`src/pages/settings/settings`）集中管理阅读偏好，全部保存在本设备 `scq_settings`，不上传：

- **字体**：8 款开源字体（仿宋、宋体、楷体、黑体、小薇、毛笔、快乐、行书）。H5 只注入选中字体的远程样式表（按 unicode-range 分片，用到才下载字形），小程序用系统字体族兜底；诗文正文、首页诗卡、分享卡同步生效。
- **纸面**：宣纸 / 素笺 / 竹简 / 绢本 / 青花 / 夜读 / 信笺 / 自定义 8 套主题。自定义图片从本机选择，H5 压缩为 dataURL、小程序用 `saveFile` 持久化，只作用于读页诗卡，不上传。
- **字号 / 拼音 / 行距**：各 3–4 档，按系数作用于读页横排、竖排、田字格三种版式与首页诗卡；拼音显隐仍由读页「拼音」按钮控制（默认关闭）。
- **简繁**：离线映射表 `src/data/s2t.json`（由 OpenCC 词典按诗库实际用字生成，约 13KB），只转诗文与释义、注释、导图、出处等阅读内容；界面按钮、默写答案、搜索匹配保持简体。
- **竖排方向**：从右到左 / 从左到右；在设置页改方向后返回读页会自动切到竖排。
- **读音**：课本读音修正（默认开）、吟诵旧读（默认关）对应 `readings.json` 的 textbook / recite 两套修正；平仄标注（默认关）只对五七言绝句、律诗生效，普通话 1/2 声为平、3/4 声为仄，常见入声字按仄标「入」，实现见 `src/utils/pingze.js`。
- **恢复默认**：二次确认后清空全部设置与自定义背景。

## 常用命令

```bash
npm install                 # 安装依赖
npm run dev:mp-weixin       # 开发模式，监听小程序编译
npm run build:mp-weixin     # 构建微信小程序产物到 dist/build/mp-weixin
npm run dev:h5              # 开发模式，浏览器预览
npm run build:h5            # 构建 H5 产物到 dist/build/h5
```

## 本地预览网页版

```bash
npm run build:h5
cd dist/build/h5
python3 -m http.server 8080 --bind 127.0.0.1
# 浏览器打开 http://127.0.0.1:8080/
```

> 部署提示：H5 产物默认用绝对路径 `/assets/...`。部署到域名根目录或独立域名可直接使用；
> 若部署到 GitHub Pages 等**子路径**，需在 `vite.config.js` 设置 `base: './'`（或子目录名）后重新构建。

## 用微信开发者工具打开

1. 执行 `npm run dev:mp-weixin` 或 `npm run build:mp-weixin`。
2. 打开微信开发者工具 → 导入项目 → 目录选择本工程下的 `dist/build/mp-weixin`。
3. AppID 已在 `src/manifest.json` 的 `mp-weixin.appid` 中填好（`wx31fe4653ea5d6f1b`），导入时会自动带出；如需更换小程序，改这里后重新编译。

## 首页设计（照原项目小程序还原）

今日一诗首页按原项目小程序截图完整还原 8 个区块：
- 品牌顶栏（印章 logo + 诗词曲 + 副标题 + 胶囊）、日期与栏目、诗词卡片（年级徽章 + 诗名 + 朝代作者 + 纯汉字诗句）、读这首 / 换一首、学段筛选（全部/小学/初中/高中）、学习统计三卡、诗人足迹 / 飞花令入口、底部 5 Tab。
- **拼音**：截图确认首页诗句为纯汉字，拼音暂不在首页逐字显示；读音修正表已就绪（`src/data/readings.json`），供后续「读这首」或拼音模式接入。
- **学段数据**： poem 新增 `stage`（小学/other）与 `grade`（年级）字段；今日一诗「全部」池取课本诗（`tb=1`），保证短诗 + 年级徽章。
- **底部导航**：自定义 `src/components/TabBar.vue`（CSS 图标，无图片依赖）；搜索页已实现，诗单 / 我的仍为占位页。
- **读这首**：H5 用浏览器语音合成朗读，小程序端暂提示后续支持。
- **学习统计**：读取本地存储 `yinshi_stats`（当前为占位 0，后续接入收藏/背诵写入）。

## 合规说明

- 诗人足迹地图后续只绘山河底图与地点标记，不绘制任何国界/海岸线/行政区划边界。
- 应用统计保持关闭（`manifest.json` 中 `uniStatistics.enable = false`）。
