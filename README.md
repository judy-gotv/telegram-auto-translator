# Telegram 自动翻译机器人

一个可在私聊与群聊中自动翻译消息的 Telegram 机器人，支持以下语言互译：中文(zh)、英文(en)、德语(de)、韩语(ko)、法语(fr)、马来语(ms)。

特性
- 自动检测消息语言并翻译到每个聊天单独设置的目标语言
- 支持私聊与群组，管理员可在群组中配置
- 可切换工作模式：auto（自动翻译所有消息）/ manual（仅在命令触发时翻译）
- 可配置翻译服务端点（默认使用 LibreTranslate），支持 API Key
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
     - LIBRETRANSLATE_URL=可选，默认 https://libretranslate.com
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
- 默认使用 LibreTranslate 的公开端点：https://libretranslate.com
- 公开端点可能存在速率限制或不稳定；建议自建或选择稳定商业服务，并在 `.env` 设置 LIBRETRANSLATE_URL 与 LIBRETRANSLATE_API_KEY。
- 你也可以替换为其他服务（如 DeepL、OpenAI 等），实现位于 [telegram-auto-translator/src/translator.js](telegram-auto-translator/src/translator.js)。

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