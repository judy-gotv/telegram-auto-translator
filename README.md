# Telegram 自动翻译机器人

一个可在私聊与群聊中自动翻译消息的 Telegram 机器人，支持以下语言互译：中文(zh)、英文(en)、德语(de)、韩语(ko)、法语(fr)、马来语(ms)。

特性
- 自动检测消息语言并翻译到每个聊天单独设置的目标语言
- 支持私聊与群组，管理员可在群组中配置
- 可切换工作模式：auto（自动翻译所有消息）/ manual（仅在命令触发时翻译）
- 可配置 LibreTranslate API 端点（需在 .env 指定），支持 API Key
- 简易 JSON 本地存储，记录每个聊天的配置

前置条件
- Node.js 18 或更高版本
- 一个 Telegram Bot Token（通过 @BotFather 创建）

快速开始
1. 安装依赖
   - 在项目目录运行：`npm install`
2. 配置环境变量
   - 复制 [telegram-auto-translator/.env.example](telegram-auto-translator/.env.example) 为 `.env`
   - 填写以下字段：
     - TELEGRAM_BOT_TOKEN=你的 Bot Token
     - LIBRETRANSLATE_URL=必填，填写你的 LibreTranslate API 基地址（例如：https://lt.example.com 或 http://localhost:5000），不可使用 Google 翻译网页链接
     - LIBRETRANSLATE_API_KEY=可选，若你的服务端启用了密钥
3. 运行
   - 开发模式（自动重载）：`npm run dev`
   - 普通启动：`npm start`

语言代码与别名
- zh: 中文（别名：cn, chinese, 中文, 汉语）
- en: 英文（别名：english, 英文）
- de: 德语（别名：german, 德语）
- ko: 韩语（别名：korean, 韩语, 朝鲜语）
- fr: 法语（别名：french, 法语）
- ms: 马来语（别名：malay, 马来语, 马来西亚语）

命令
- /start 显示机器人介绍与当前聊天配置
- /help 显示帮助与示例
- /settarget <lang> 设置当前聊天的目标语言（例如：/settarget en）
- /setmode <auto|manual> 设置工作模式

工作模式说明
- auto 模式：机器人会尝试检测每条文本消息的语言；当消息语言与目标语言不同且可识别时，自动翻译并回复译文。
- manual 模式：仅在使用命令时翻译（例如未来可扩展 /translate），默认不自动翻译。

存储与隐私
- 机器人在 [telegram-auto-translator/data/users.json](telegram-auto-translator/data/users.json) 中保存每个聊天的目标语言与模式。
- 不会持久化原始消息内容，仅保存必要的配置。
- 若部署到公共环境，请注意备份与访问控制。

翻译服务
- 使用 LibreTranslate API；请在 `.env` 设置 LIBRETRANSLATE_URL（必填）与可选 LIBRETRANSLATE_API_KEY，例如：https://lt.example.com 或 http://localhost:5000
- 请勿使用 Google 翻译网页链接（如 https://translate.google.com/...），该链接并非可调用 API
- 你也可以替换为其他服务（如 DeepL、OpenAI 等），实现位于 [telegram-auto-translator/src/translator.js](telegram-auto-translator/src/translator.js)

自建 LibreTranslate（Docker）快速部署
1. 安装 Docker Desktop（Windows 11，启用 WSL2）。
2. 拉取镜像：
   - docker pull libretranslate/libretranslate:latest
3. 运行服务：
   - docker run -d --name libretranslate -p 5000:5000 -e LT_LOAD_PREPACKAGED_MODELS=true libretranslate/libretranslate:latest
4. 验证服务：在浏览器访问 http://localhost:5000/languages 应返回语言列表。
5. 在本项目配置：
   - 复制 [telegram-auto-translator/.env.example](telegram-auto-translator/.env.example) 为 .env
   - 设置 LIBRETRANSLATE_URL=http://localhost:5000；如启用密钥，填写 LIBRETRANSLATE_API_KEY
6. 语种覆盖说明：
   - 实际可用语种由服务端模型决定；内部支持列表见 [languages.js](telegram-auto-translator/src/languages.js:7)，翻译流程实现见 [translator.translate()](telegram-auto-translator/src/translator.js:89)。
   - 部分语种（如 ms）可能不被某些模型覆盖；当服务端 /languages 不含该语种时，翻译请求可能失败或被跳过。

部署建议
- 使用进程管理器（如 pm2）或容器部署
- 定期更新依赖，监控日志（本项目使用 pino）

故障排查
- 启动报错“BOT TOKEN is missing”：检查 `.env` 是否正确填写 TELEGRAM_BOT_TOKEN
- 翻译失败或超时：检查 LIBRETRANSLATE_URL 是否可用，或设置 API Key
- 群组未生效：确保机器人已被添加且有发送消息权限

目录结构
- [telegram-auto-translator/src/bot.js](telegram-auto-translator/src/bot.js) 机器人入口与指令处理
- [telegram-auto-translator/src/translator.js](telegram-auto-translator/src/translator.js) 翻译与语言检测
- [telegram-auto-translator/src/languages.js](telegram-auto-translator/src/languages.js) 语言代码与别名映射
- [telegram-auto-translator/src/config.js](telegram-auto-translator/src/config.js) 环境变量与默认配置
- [telegram-auto-translator/src/storage.js](telegram-auto-translator/src/storage.js) 聊天配置的 JSON 存储
- [telegram-auto-translator/data/users.json](telegram-auto-translator/data/users.json) 持久化数据文件
- [telegram-auto-translator/.env.example](telegram-auto-translator/.env.example) 环境变量示例

许可证
- 本项目采用 MIT 许可证，你可自由使用与修改。

反馈
- 如需新功能或遇到问题，可在 README 中列出的模块文件中进行修改并重新部署。

---

## 其他可自建选项与权衡

说明：本项目现成适配的是 LibreTranslate 的 REST API（/languages、/detect、/translate），实现位于 [translator.js](telegram-auto-translator/src/translator.js)。如果你想换用其他开源翻译后端，请评估其接口是否兼容；如不兼容，可按下述“适配指南”扩展一个 provider，同时保持以下对外 API 不变：
- [translator.detectLanguage()](telegram-auto-translator/src/translator.js:72)
- [translator.translate()](telegram-auto-translator/src/translator.js:89)
- [translator.getSupportedLanguages()](telegram-auto-translator/src/translator.js:136)
语言代码归一化与校验继续复用 [languages.normalizeLanguage()](telegram-auto-translator/src/languages.js:80) 与 [languages.isSupported()](telegram-auto-translator/src/languages.js:97)。

### 方案 A：继续使用 LibreTranslate（推荐）
- 特点：CPU 友好、Docker 一键起、接口已对接；底层使用 Argos Translate 模型，首次涉及的语对会自动下载模型。
- 适用：资源有限、追求即用即走、接受“中等”翻译质量与覆盖的场景。
- 已提供的部署与配置步骤见上文“自建 LibreTranslate（Docker）快速部署”。

### 方案 B：OPUS-MT（MarianMT）自建
- 特点：Helsinki-NLP 基于 Marian 的开源模型，覆盖常见语种；CPU 可跑，质量与风格和 Argos 相近或略有差异。
- 形态：通常以 Python + FastAPI/Flask 封装 REST 服务；接口往往与 LibreTranslate 不同（字段名、分词/前后处理不同）。
- 适配要点：
  - 接口不兼容 LibreTranslate，需要在 [translator.js](telegram-auto-translator/src/translator.js) 添加一个可切换的 provider（见下文“适配指南”）。
  - 注意中文分词（zh）与标点、Truecasing 等预处理；必要时在服务端做正则清洗和句子切分。
- 资源：CPU 可用，吞吐量依模型大小与并发有关；可多进程/多实例水平扩展。

### 方案 C：NLLB-200 自建（高质量/高资源）
- 特点：语种覆盖广、质量较高；适合跨多语种（含低资源语）场景。
- 形态：常见做法是将 NLLB 权重转换为 CTranslate2，使用其 HTTP 服务器或自行封装 REST；接口不兼容 LibreTranslate。
- 资源：模型体积大（数 GB），GPU 推理更佳；CPU 也可但速度慢、占用高。
- 适配要点：
  - 因接口不同，同样需要新增 provider 适配层。
  - 注意 NLLB 的语言标签与我们内部的语言代码映射，仍需通过 [languages.normalizeLanguage()](telegram-auto-translator/src/languages.js:80) 做统一。

### Provider 适配指南（保留对外契约）
若你决定替换后端，但又不改变上层机器人逻辑（例如 [bot.on('text', …)](telegram-auto-translator/src/bot.js:133) 的调用方式），建议：
1. 保持 translator 的对外 API 不变：  
   - [detectLanguage()](telegram-auto-translator/src/translator.js:72) 返回我们内部的 canonical 语言码（如 'zh','en'…），未识别返回 null；  
   - [translate()](telegram-auto-translator/src/translator.js:89) 返回 { text, source, target, skipped? }；  
   - [getSupportedLanguages()](telegram-auto-translator/src/translator.js:136) 返回内部受支持 canonical 列表（与 [languages.js](telegram-auto-translator/src/languages.js:7) 对齐）。
2. 抽象 provider：将具体 HTTP 请求与响应解析封装在单独模块中，由 translator 根据环境变量选择调用：
   - 示例环境变量：PROVIDER=libre | opusmt | nllb
   - translator 内部根据 PROVIDER 分支到不同实现，但对上层暴露同样的 detect/translate/supported。
3. 语言映射：任何服务端返回的语言标识，先经 [languages.canonicalFromServerCode()](telegram-auto-translator/src/languages.js:105) 与 [languages.normalizeLanguage()](telegram-auto-translator/src/languages.js:80) 归一化，再参与逻辑判断。
4. 错误与超时：沿用当前超时配置（在 [Config](telegram-auto-translator/src/config.js:15) 的 translate.timeoutMs），并在 translator 中记录日志，返回一致的异常或 skipped 标识，避免上层行为改变。

提示：如果你只追求“无限免费+稳定”，优先使用 LibreTranslate 自建；当质量或语种覆盖成为瓶颈，再评估 OPUS-MT 或 NLLB，并按“适配指南”扩展 provider。