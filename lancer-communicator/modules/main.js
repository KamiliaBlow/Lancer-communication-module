import { LancerCommunicator, MODULE_ID } from './communicator.js';
import { registerSettings } from './settings.js';
import { registerAPI } from './api.js';

// ─── Инициализация модуля ──────────────────────────────────────

Hooks.once('init', () => {
    console.log('Lancer Communicator | Initializing');
    registerSettings();
    registerAPI();

    // Кнопка в инструментах токенов. Структура панели сцены (Record по имени группы,
    // инструменты — Record по имени инструмента) одинакова в V13 и V14;
    // кнопки (button: true) обрабатываются через onChange
    Hooks.on('getSceneControlButtons', (controls) => {
        if (!game.user.isGM && !game.settings.get(MODULE_ID, 'allowPlayersAccess')) return;

        const tokenControl = controls.tokens
            ?? Object.values(controls).find(c => c.name === 'tokens' || c.name === 'token');
        if (!tokenControl?.tools) return;

        tokenControl.tools.communicator = {
            name: 'communicator',
            title: game.i18n.localize('LANCER.Settings.Communicator') || 'Lancer Communicator',
            icon: 'fas fa-satellite-dish',
            visible: true,
            button: true,
            onChange: () => {
                LancerCommunicator.debug('Scene control button clicked');
                LancerCommunicator.openCommunicatorSettings();
            }
        };
    });

    // Команда чата /lcm
    Hooks.on('chatMessage', (chatLog, messageText) => {
        if (!messageText.trim().startsWith('/lcm')) return;
        handleLancerCommunicatorCommand(messageText);
        return false; // Не отправляем команду в чат как обычное сообщение
    });

    // Кнопка журнала в сайдбаре: возвращается после каждого рендера сайдбара и его вкладок
    Hooks.on('renderSidebar', () => injectLogButton());
    Hooks.on('renderSidebarTab', () => injectLogButton());

    // Клик по прикреплённому изображению (сообщение, карточка в чате, журнал) открывает его отдельно
    document.addEventListener('click', (event) => {
        const image = event.target.closest?.('img[data-lcm-popout]');
        if (image) LancerCommunicator.openImagePopout(image.getAttribute('src'));
    });
});

// ─── Готовность системы ────────────────────────────────────────

Hooks.once('ready', () => {
    console.log('Lancer Communicator | Ready');
    applyCssVariables();
    LancerCommunicator.initSocketListeners();
});

/**
 * Применяет сохранённые настройки к CSS-переменным документа
 */
function applyCssVariables() {
    try {
        const fontSize = game.settings.get(MODULE_ID, 'messageFontSize') || 14;
        const fontFamily = game.settings.get(MODULE_ID, 'fontFamily') || 'MOSCOW2024';
        const messageWidth = game.settings.get(MODULE_ID, 'globalMessageWidth') || 40;

        setCssVariables(fontSize, fontFamily, messageWidth);
        LancerCommunicator.debug('Module ready', { fontSize, fontFamily, messageWidth });
    } catch (error) {
        console.error('Lancer Communicator | Error applying CSS settings:', error);
        setCssVariables(14, 'MOSCOW2024', 40);
    }
}

function setCssVariables(fontSize, fontFamily, messageWidth) {
    const root = document.documentElement.style;
    root.setProperty('--message-font-size', `${fontSize}px`);
    root.setProperty('--message-font', fontFamily);
    root.setProperty('--message-width', `${messageWidth}%`);
    root.setProperty('--message-left', `${(100 - messageWidth) / 2}%`);
}

// ─── Команда чата /lcm ─────────────────────────────────────────

/**
 * Обрабатывает команды Lancer Communicator в чате (/lcm …)
 * @param {string} messageText - Введённый пользователем текст
 */
function handleLancerCommunicatorCommand(messageText) {
    const rawArgs = messageText.trim().substring(4).trim(); // Убираем "/lcm"

    if (!rawArgs) {
        LancerCommunicator.openCommunicatorSettings();
        return;
    }

    const args = rawArgs.split(/\s+/);
    const cmd = args[0].toLowerCase();

    if (cmd === 'config') {
        LancerCommunicator.openCommunicatorSettings();
    } else if (cmd === 'log' || cmd === 'history') {
        LancerCommunicator.openSaveMessagesDialog();
    } else if (cmd === 'help') {
        displayHelpMessage();
    } else if (cmd === 'send') {
        handleDirectSend(rawArgs.substring(4).trim()); // Убираем "send"
    } else {
        ui.notifications.warn(game.i18n.format('LANCER.Settings.ChatCommand.Unknown', { cmd }));
    }
}

/**
 * Показывает справку по командам шёпотом самому себе
 */
function displayHelpMessage() {
    const key = 'LANCER.Settings.ChatCommand.';
    const line = name => `<p style="margin: 4px 0;">${game.i18n.localize(key + name)}</p>`;
    const helpContent = `
        <div class="lcm-chat-help">
            <h3 style="border-bottom: 1px solid var(--lcm-neon-green, #03FB8D); padding-bottom: 3px; color: var(--lcm-neon-green, #03FB8D); margin-top: 0;">${game.i18n.localize(key + 'HelpTitle')}</h3>
            ${line('HelpConfig')}
            ${line('HelpLog')}
            ${line('HelpSend')}
            ${line('HelpHelp')}
        </div>
    `;

    ChatMessage.create({
        user: game.user.id,
        content: helpContent,
        whisper: [game.user.id],
        speaker: { alias: 'Lancer Communicator' }
    });
}

/**
 * Отправляет сообщение коммуникатора напрямую: /lcm send [Персонаж] | [Текст]
 * @param {string} sendContent - Текст после "send"
 */
function handleDirectSend(sendContent) {
    if (!sendContent) {
        ui.notifications.warn(game.i18n.localize('LANCER.Settings.ChatCommand.SendUsage'));
        return;
    }

    let characterName = '';
    let message = '';

    if (sendContent.includes('|')) {
        const parts = sendContent.split('|');
        characterName = parts[0].trim();
        message = parts.slice(1).join('|').trim();
    } else {
        message = sendContent.trim();
        const activeToken = canvas.tokens?.controlled?.[0];
        characterName = activeToken?.actor?.name
            || game.user.character?.name
            || game.settings.get(MODULE_ID, 'lastCharacterName')
            || game.user.name;
    }

    if (!message) {
        ui.notifications.warn(game.i18n.localize('LANCER.Settings.ChatCommand.EmptyMessage'));
        return;
    }

    // Ищем портрет по имени актёра
    let portraitPath = game.actors.getName(characterName)?.img ?? '';
    if (!portraitPath) {
        portraitPath = game.settings.get(MODULE_ID, 'lastPortrait') || game.user.avatar || 'icons/svg/mystery-man.svg';
    }

    const getSetting = key => game.settings.get(MODULE_ID, key);

    // Позиционные аргументы — как у sendCommunicatorMessage; изображение команда не прикрепляет
    LancerCommunicator.sendCommunicatorMessage(
        characterName,
        portraitPath,
        message,
        getSetting('lastSound') || '',
        getSetting('lastVoiceover') || '',
        '',
        getSetting('lastMessageStyle') || 'green',
        getSetting('messageFontSize') || 14,
        getSetting('fontFamily') || 'MOSCOW2024',
        getSetting('lastTypingSpeed'),
        getSetting('lastMessageWidth') || getSetting('globalMessageWidth') || 40,
        getSetting('postToChat')
    );
}

// ─── Кнопка журнала в сайдбаре ─────────────────────────────────

/**
 * Вставляет кнопку журнала в меню сайдбара
 */
function injectLogButton() {
    try {
        // Кнопка уже на месте — хук срабатывает при каждом рендере вкладок
        if (document.getElementById('lcm-save-messages-btn')) return;

        const isGM = game.user?.isGM;
        const allowExport = isGM || (game.settings.get(MODULE_ID, 'allowPlayersExport') ?? false);
        const allowAccess = isGM || (game.settings.get(MODULE_ID, 'allowPlayersAccess') ?? true);
        if (!allowAccess && !allowExport) return;

        const menuEl = document.querySelector('#sidebar menu.flexcol')
            ?? document.querySelector('#ui-right menu.flexcol')
            ?? document.querySelector('menu.flexcol');
        if (!menuEl) return;

        const tooltipText = game.i18n.localize('LANCER.Settings.ChatLog.ButtonTitle') || 'Communicator Log';

        const liItem = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'lcm-save-messages-btn';
        btn.className = 'lcm-save-btn ui-control plain icon fas fa-satellite-dish';
        btn.setAttribute('data-tooltip', tooltipText);
        btn.setAttribute('aria-label', tooltipText);
        btn.setAttribute('data-action', 'openCommunicatorLog');
        btn.title = tooltipText;
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            LancerCommunicator.openSaveMessagesDialog();
        });

        liItem.appendChild(btn);
        menuEl.prepend(liItem);
        LancerCommunicator.debug('Log button injected into menu.flexcol');
    } catch (err) {
        console.warn('Lancer Communicator | Could not inject log button:', err);
    }
}
