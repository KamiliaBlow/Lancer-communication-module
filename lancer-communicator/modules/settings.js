/**
 * Модуль регистрации настроек Lancer Communicator
 */
import { MODULE_ID } from './communicator.js';

export function registerSettings() {
    const MODULE = MODULE_ID;
    // Обёртка обязательна: localize читает this.translations и без привязки к game.i18n падает
    const t = key => game.i18n.localize(key);

    // ─── Настройки для пользователей ─────────────────────────────

    game.settings.register(MODULE, 'postToChat', {
        name: t('LANCER.Settings.PostToChat'),
        hint: t('LANCER.Settings.PostToChatHint'),
        scope: 'world',
        config: true,
        type: Boolean,
        default: true
    });

    game.settings.register(MODULE, 'postImageToChat', {
        name: t('LANCER.Settings.PostImageToChat'),
        hint: t('LANCER.Settings.PostImageToChatHint'),
        scope: 'client',
        config: true,
        type: Boolean,
        default: true
    });

    game.settings.register(MODULE, 'allowPlayersAccess', {
        name: t('LANCER.Settings.AllowPlayersAccess'),
        hint: t('LANCER.Settings.AllowPlayersAccessHint'),
        scope: 'world',
        config: true,
        type: Boolean,
        default: true
    });

    game.settings.register(MODULE, 'allowPlayersExport', {
        name: t('LANCER.Settings.AllowPlayersExport'),
        hint: t('LANCER.Settings.AllowPlayersExportHint'),
        scope: 'world',
        config: true,
        type: Boolean,
        default: false
    });

    game.settings.register(MODULE, 'globalTypingSpeed', {
        name: t('LANCER.Settings.globalTypingSpeed'),
        hint: t('LANCER.Settings.globalTypingSpeedHint'),
        scope: 'world',
        config: true,
        type: Number,
        range: { min: 50, max: 180, step: 10 },
        default: 130
    });

    game.settings.register(MODULE, 'voiceVolume', {
        name: t('LANCER.Settings.voiceVolume'),
        hint: t('LANCER.Settings.voiceVolumeHint'),
        scope: 'world',
        config: true,
        type: Number,
        range: { min: 0.1, max: 1.0, step: 0.05 },
        default: 0.3
    });

    game.settings.register(MODULE, 'messageFontSize', {
        name: t('LANCER.Settings.FontSize'),
        hint: t('LANCER.Settings.FontSizeHint'),
        scope: 'world',
        config: true,
        type: Number,
        range: { min: 10, max: 32, step: 1 },
        default: 14,
        onChange: (value) => {
            document.documentElement.style.setProperty('--message-font-size', `${value}px`);
        }
    });

    game.settings.register(MODULE, 'globalMessageWidth', {
        name: t('LANCER.Settings.globalMessageWidth'),
        hint: t('LANCER.Settings.globalMessageWidthHint'),
        scope: 'world',
        config: true,
        type: Number,
        range: { min: 20, max: 90, step: 5 },
        default: 40,
        onChange: (value) => {
            document.documentElement.style.setProperty('--message-width', `${value}%`);
            document.documentElement.style.setProperty('--message-left', `${(100 - value) / 2}%`);
        }
    });

    game.settings.register(MODULE, 'enableTextShake', {
        name: t('LANCER.Settings.EnableTextShake'),
        hint: t('LANCER.Settings.EnableTextShakeHint'),
        scope: 'world',
        config: true,
        type: Boolean,
        default: true
    });

    game.settings.register(MODULE, 'debugMode', {
        name: t('LANCER.Settings.debugMode'),
        hint: t('LANCER.Settings.debugModeHint'),
        scope: 'world',
        config: true,
        type: Boolean,
        default: false
    });

    // ─── Скрытые клиентские настройки ─────────────────────────────

    game.settings.register(MODULE, 'fontFamily', {
        name: t('LANCER.Settings.FontFamily'),
        hint: t('LANCER.Settings.FontFamilyHint'),
        scope: 'client',
        config: false,
        type: String,
        default: 'MOSCOW2024'
    });

    // Последние использованные значения — подставляются в диалог при следующем открытии
    const lastUsed = {
        lastPortrait: { name: 'LANCER.Settings.LastSelectPortrait', type: String, default: '' },
        lastSound: { name: 'LANCER.Settings.LastSelectSound', type: String, default: '' },
        lastCharacterName: { name: 'LANCER.Settings.LastCharacterName', type: String, default: '' },
        lastMessageStyle: { name: 'LANCER.Settings.LastMessageStyle', type: String, default: 'green' },
        lastVoiceover: { name: 'LANCER.Settings.LastVoiceover', type: String, default: '' },
        lastTypingSpeed: { name: 'LANCER.Settings.LastTypingSpeed', type: Number, default: null },
        lastMessageWidth: { name: 'LANCER.Settings.LastMessageWidth', type: Number, default: null },
        lastImage: { name: 'LANCER.Settings.LastSelectImage', type: String, default: '' }
    };
    for (const [key, { name, type, default: defaultValue }] of Object.entries(lastUsed)) {
        game.settings.register(MODULE, key, {
            name: t(name),
            scope: 'client',
            config: false,
            type,
            default: defaultValue
        });
    }
}
