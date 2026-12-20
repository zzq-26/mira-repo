# mira 精选源仓库（2026-12-20 全面审计整理）

一个链接订阅全部可用源。死源已删，登录/自备服务器源单独放 `optional/`，不装不影响使用。

## 里面有什么

| 文件 | 用途 | mira 里怎么加 |
|---|---|---|
| `index.json` + `*.js` | Venera 型精选源 22 个 | 源管理 → 添加仓库 → 粘贴 `https://gitee.com/give_me_some_strength/mira-repo/raw/master/index.json` |
| `store.json` | 皮皮喵引擎型精选源 20 个 | 源管理 → 皮皮喵 store → 粘贴 `https://gitee.com/give_me_some_strength/mira-repo/raw/master/store.json` |
| `optional/index.json` + `optional/*.js` | 可选源 10 个（6 个需登录/自备服务器 + 4 个 Gitee 451 本地导入） | 同上，地址换成 `https://gitee.com/give_me_some_strength/mira-repo/raw/master/optional/index.json` |

> 说明：mira 的两种源格式不同（JS 源 vs 引擎规则源），所以是两个订阅地址，但都在你这一个仓库/域名下，以后只维护这一处。

### 主索引 22 源（index.json，2026-12-20 审计口径）
- **五环节全通过（8）**：nhentai、禁漫天堂、hitomi.la（封面已改 webp 小图 1.1.8，待真机确认）、comick、优酷漫画、再漫画、漫画人、热辣漫画
- **部分通过（4）**：拷贝漫画（详情沙盒连接重置、图床 403 待真机判别）、ehentai（正文待设备确认；封面 URL 守卫已修 1.2.2）、漫蛙吧（列表/详情/章节正常，图片疑似加密无法解码）、GoDa漫画（图片 CDN 沙盒 403，用户设备有可用先例）
- **沙盒无法验证（10，不判死）**：拷贝漫画(多账号)、Komiic、包子漫画、MangaDex、爱看漫、少年ジャンプ＋、漫画柜、カドコミ、CCC追漫台、嗨皮漫画——均为机房 IP 出口被封/WAF/地区限制，以设备实测为准
- 漫小肆默认域名已改成 jjmhw1.top。包子/漫小肆版本号已 +1，装过旧版的会收到更新。

### 皮皮喵精选 20 源（store.json）
腾讯漫画、知音漫客、漫漫漫画（正版+PC）、咚漫、猎奇漫画、大魔兔、动漫星空、读漫屋、漫画客、楠楠漫画、土豪漫画网、漫画1234、X漫、漫画大湿、可漫画、沐沐漫画、L漫画、爱优漫（APP）、神漫画（后两个为 2026-12-18 修复规则后全链路复测通过）。皮皮喵版漫小肆与 Venera 版同站已去重删除，只保留 Venera 版。均为 2026-12-18 实测全链路正常（楠楠漫画靠 mira 新版图片防盗链重试修复）。原 store 493 个里其余未实测/已失效的没收进来。

### 已删除（跑路/改版，1 个）
- 漫画1234 Venera 版（mh1234）：跳广告页；皮皮喵版漫画1234 正常，已在 store.json 里

## 可选源（optional/ 10 个）

其中 6 个不是坏了，是必须有你的账号/服务器，所以单独放可选索引，想用再装；另 4 个（18漫画、漫小肆、H-Comic、jcomic.net）无登录依赖，是因 Gitee raw 返回 451 内容拦截才放 optional，需从源包 zip 解压后在 App 内本地导入：

- **Picacg**：注册账号后在源设置里登录（账号密码只填在 mira 里，不要发给任何人）
- **MYCOMIC**：源设置点「登录」，用内置浏览器过一次 Cloudflare 验证即可，不一定需要账号
- **紳士漫畫（wnacg）**：在源设置填当前可用的自定义域名
- **Kavita / Komga / Lanraragi**：自备服务器源，填你自己服务器地址（Lanraragi 还要 API key）；没有自建服务器就不用装

## 发布（Gitee 仓库）

本仓库托管在 Gitee 公开仓库 `give_me_some_strength/mira-repo`，订阅走 raw 直链（国内直连快）：

- Venera 系：`https://gitee.com/give_me_some_strength/mira-repo/raw/master/index.json`
- 皮皮喵系：`https://gitee.com/give_me_some_strength/mira-repo/raw/master/store.json`
- 可选源：`https://gitee.com/give_me_some_strength/mira-repo/raw/master/optional/index.json`

把本文件夹全部文件传到仓库根目录即可（`optional/` 子目录保留）。以后更新源：改完文件重新上传/提交即可，不用再部署。

> **分支注意**：上面链接假设默认分支是 `master`（Gitee 常见默认）。如果你的仓库默认分支是 `main`，把链接里的 `raw/master` 改成 `raw/main`，并同步改各源脚本里的更新地址与 mira 的默认订阅。
>
> **备用**：旧 Cloudflare 地址 `https://mira-sources.pages.dev/` 保留作备用，mira 一键订阅在 Gitee 失败时会自动切备用。

## 以后加新源
- **JS 型源**：把 `xxx.js` 放进根目录，在 `index.json` 加一条 `{"name":..,"fileName":"xxx.js","key":..,"version":..,"sha256":..}`（sha256 可用 set-base-url.py 自动刷新），重新部署
- **引擎型源**：把规则条目加进 `store.json` 的 `sources` 数组
- 源文件里的 `url = "..."` 是它自己的更新地址，指向本仓库对应文件即可

## 改 mira 默认订阅（可选）
发布后想让 mira 默认就带这个仓库：改 `lib/foundation/consts.dart` 的 `Constants.defaultSourceRepo` 为你的 `index.json` 地址、`Constants.defaultPpcatStore` 为你的 `store.json` 地址，重新编译。不改也能用，手动在源管理里添加仓库即可。

## 校验
发布前可自查：`index.json`/`store.json` 能被 JSON 解析、每个 fileName 文件都存在、`node --check *.js` 无语法错误（本次打包前已全部校验通过）。

## 皮皮喵全量复查说明（2026-12-18）
线上 store 共 493 条（去重 483 源）已全部尝试实测。因测试机出网需逐站点审批、无法批量放行，本轮仅 78 源拿到 HTTP 响应：全链路通过 3（腾讯漫画、知音漫客、漫漫漫画PC，均已在精选内）、部分可用 25、规则失效 21、WAF 拦截 20、站点/证书异常 14、其余 400 为审批/出口超时「未验证」（不等于源已死）。精选 store.json 维持上一轮实测通过的 19 源，未验证源不收录也不删除；详细清单见 mira 项目 PPCAT_FULL_CHECK-20261218.md。


## Gitee 451 拦截的源

jcomic.net、H-Comic、漫小肆、18漫画 4 个源文件在 Gitee raw 返回 451（内容拦截，疑似站点域名在拦截名单），已移出主订阅放到 `optional/`。raw 链接同样下不了，需要时从源包 zip 解压出对应 .js，在 App 里本地导入。
"# mira-repo" 
"# mira-repo" 
