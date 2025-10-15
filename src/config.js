// config.js
// 集中式配置加载（dotenv），提供默认值与基础校验。
// 供机器人与翻译模块使用：包含 Telegram Token、翻译服务端点、默认模式、日志级别等。

import dotenv from 'dotenv';
dotenv.config();

/**
 * 将多种“真值”字符串解析成布尔值
 */
function parseBool(v) {
  return /^(1|true|yes|on)$/i.test(String(v || '').trim());
}

const Config = {
  telegram: {
    // Telegram Bot Token（必填）
    botToken: process.env.TELEGRAM_BOT_TOKEN || ''
  },
  translate: {
    // 默认使用 LibreTranslate 公共端点；建议自建或配置稳定端点
    url: process.env.LIBRETRANSLATE_URL || 'https://libretranslate.com',
    // 若你的服务启用了 API Key，可在此设置
    apiKey: process.env.LIBRETRANSLATE_API_KEY || '',
    // 请求超时（毫秒）
    timeoutMs: Number.parseInt(process.env.REQUEST_TIMEOUT_MS || '20000', 10)
  },
  bot: {
    // 机器人默认目标语言（用于新聊天的初始值）
    defaultTargetLang: (process.env.DEFAULT_TARGET_LANG || 'en').toLowerCase(),
    // 工作模式：auto（自动翻译所有消息）/ manual（仅命令触发）
    defaultMode: (process.env.DEFAULT_MODE || 'auto').toLowerCase(),
    // 群组是否仅允许管理员配置（true/false）
    adminOnlyInGroups: parseBool(process.env.ADMIN_ONLY_IN_GROUPS || 'false')
  },
  log: {
    // 日志级别：fatal,error,warn,info,debug,trace,silent
    level: (process.env.LOG_LEVEL || 'info').toLowerCase()
  }
};

export { Config };

/**
 * 返回配置错误列表；由入口文件在启动前进行提示。
 */
export function validateConfig() {
  const errors = [];
  if (!Config.telegram.botToken) {
    errors.push('TELEGRAM_BOT_TOKEN is missing');
  }
  if (!Config.translate.url) {
    errors.push('LIBRETRANSLATE_URL is missing');
  }
  const modeOk = ['auto', 'manual'].includes(Config.bot.defaultMode);
  if (!modeOk) {
    errors.push('DEFAULT_MODE must be "auto" or "manual"');
  }
  return errors;
}

export default Config;