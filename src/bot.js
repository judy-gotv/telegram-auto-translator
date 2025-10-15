// bot.js
// Telegram bot entry: commands, auto-translation, and chat config handling.

import { Telegraf } from 'telegraf';
import pino from 'pino';
import Config, { validateConfig } from './config.js';
import { listSupported, normalizeLanguage, displayName } from './languages.js';
import { getChatConfig, setChatTargetLang, setChatMode } from './storage.js';
import { translate } from './translator.js';

const logger = pino({ level: Config.log.level, name: 'bot' });

// Validate config before starting
const configErrors = validateConfig();
if (configErrors.length) {
  for (const e of configErrors) {
    logger.error(`Config error: ${e}`);
  }
  throw new Error('Invalid configuration. Fix .env and try again.');
}

const bot = new Telegraf(Config.telegram.botToken);

function isPrivateChat(ctx) {
  return ctx.chat?.type === 'private';
}

async function isAdmin(ctx) {
  if (isPrivateChat(ctx)) return true; // allow user to configure in private chat
  try {
    const member = await ctx.telegram.getChatMember(ctx.chat.id, ctx.from.id);
    return ['administrator', 'creator'].includes(member?.status);
  } catch (err) {
    logger.warn({ err: String(err) }, 'Failed to getChatMember for admin check');
    return false;
  }
}

async function ensureCanConfigure(ctx) {
  if (!Config.bot.adminOnlyInGroups) return true;
  if (isPrivateChat(ctx)) return true;
  const ok = await isAdmin(ctx);
  if (!ok) {
    await ctx.reply('仅群管理员可以更改此群的机器人设置（当前启用了管理员限制）。');
  }
  return ok;
}

function formatSupportedLanguages() {
  const arr = listSupported();
  return arr.map(({ code, name }) => `${code}(${name})`).join(', ');
}

function isCommandMessage(ctx) {
  const text = ctx.message?.text || '';
  return typeof text === 'string' && text.trim().startsWith('/');
}

// /start
bot.start(async (ctx) => {
  const chatId = ctx.chat.id;
  const cfg = await getChatConfig(chatId);
  await ctx.reply([
    '🤖 Telegram 自动翻译机器人已启动',
    `- 目标语言: ${cfg.targetLang} (${displayName(cfg.targetLang)})`,
    `- 工作模式: ${cfg.mode}`,
    '',
    '可用命令：',
    '/help 查看帮助',
    '/settarget <lang> 设置目标语言，例如 "/settarget en"',
    '/setmode <auto|manual> 设置工作模式，例如 "/setmode auto"'
  ].join('\n'));
});

// /help
bot.help(async (ctx) => {
  await ctx.reply([
    '帮助：',
    '- 机器人支持在私聊与群聊中进行自动翻译。',
    '- 支持的语言代码：' + formatSupportedLanguages(),
    '',
    '命令：',
    '/settarget <lang> 设置当前聊天的目标语言（例如：/settarget en）',
    '/setmode <auto|manual> 设置工作模式（auto 自动翻译，manual 仅命令触发）',
    '',
    '说明：',
    '- auto 模式下：当消息语言与目标语言不同，将自动翻译并回复译文。',
    '- manual 模式下：机器人不会自动翻译（可扩展为 /translate 命令）。'
  ].join('\n'));
});

// /settarget <lang>
bot.command('settarget', async (ctx) => {
  if (!(await ensureCanConfigure(ctx))) return;
  const text = ctx.message?.text || '';
  const arg = text.split(' ').slice(1).join(' ').trim();
  if (!arg) {
    await ctx.reply('用法：/settarget <lang>\n支持语言：' + formatSupportedLanguages());
    return;
  }
  const code = normalizeLanguage(arg);
  if (!code) {
    await ctx.reply('不支持的语言：' + arg + '\n支持语言：' + formatSupportedLanguages());
    return;
  }
  try {
    const cfg = await setChatTargetLang(ctx.chat.id, code);
    await ctx.reply(`已设置目标语言为：${cfg.targetLang}（${displayName(cfg.targetLang)}）`);
  } catch (err) {
    logger.warn({ err: String(err) }, 'Failed to set target language');
    await ctx.reply('设置目标语言失败：' + String(err.message || err));
  }
});

// /setmode <auto|manual>
bot.command('setmode', async (ctx) => {
  if (!(await ensureCanConfigure(ctx))) return;
  const text = ctx.message?.text || '';
  const arg = text.split(' ').slice(1).join(' ').trim().toLowerCase();
  if (!['auto', 'manual'].includes(arg)) {
    await ctx.reply('用法：/setmode <auto|manual>\n示例：/setmode auto');
    return;
  }
  try {
    const cfg = await setChatMode(ctx.chat.id, arg);
    await ctx.reply(`已设置工作模式为：${cfg.mode}`);
  } catch (err) {
    logger.warn({ err: String(err) }, 'Failed to set mode');
    await ctx.reply('设置模式失败：' + String(err.message || err));
  }
});

// Auto-translate incoming text messages
bot.on('text', async (ctx) => {
  // Skip commands
  if (isCommandMessage(ctx)) return;
  // Skip messages from bots
  if (ctx.from?.is_bot) return;

  const text = ctx.message?.text || '';
  if (!text.trim()) return;

  const chatId = ctx.chat.id;
  const cfg = await getChatConfig(chatId);

  if (cfg.mode !== 'auto') {
    // In manual mode, do nothing for generic text
    return;
  }

  try {
    const result = await translate(text, cfg.targetLang, null);
    if (result.skipped) {
      // Same language or empty; do not spam
      logger.debug({ reason: result.reason }, 'Skipped translation');
      return;
    }
    const srcLabel = result.source ? displayName(result.source) : '未知';
    const tgtLabel = displayName(result.target);
    const header = `(${srcLabel} → ${tgtLabel})`;
    await ctx.reply([header, result.text].join('\n'));
  } catch (err) {
    logger.warn({ err: String(err) }, 'Translate failed');
    await ctx.reply('翻译失败，请稍后再试。');
  }
});

// Start bot
bot.launch().then(() => {
  logger.info('Bot started');
}).catch((err) => {
  logger.error({ err: String(err) }, 'Failed to launch bot');
  process.exit(1);
});

// Graceful stop
process.once('SIGINT', () => {
  logger.info('SIGINT received, stopping bot…');
  bot.stop('SIGINT');
});
process.once('SIGTERM', () => {
  logger.info('SIGTERM received, stopping bot…');
  bot.stop('SIGTERM');
});