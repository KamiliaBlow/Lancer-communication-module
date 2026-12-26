/** Идентификатор модуля */
export const MODULE_ID = 'lancer-communicator';

/** Таблица экранирования HTML-спецсимволов */
const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Атрибут-маркер изображений, открывающихся в отдельном окне по клику */
const POPOUT_ATTR = 'data-lcm-popout';

/**
 * Тело «быстрого» макроса коммуникатора.
 *
 * ВНИМАНИЕ: функция сериализуется в текст макроса через toString() и выполняется
 * в глобальной области видимости Foundry. Внутри доступны только глобальные
 * переменные Foundry и аргумент CONFIG — ссылаться на другие функции модуля нельзя.
 * Отступ тела в 4 пробела при сериализации снимается.
 *
 * @param {Object} CONFIG - Параметры, зафиксированные при создании макроса
 */
async function lancerQuickMacro(CONFIG) {
    const MODULE = 'lancer-communicator';
    const globalTypingSpeed = game.settings.get(MODULE, 'globalTypingSpeed');
    const defaultFontSize = game.settings.get(MODULE, 'messageFontSize') || CONFIG.fontSize;
    const defaultMessageWidth = game.settings.get(MODULE, 'lastMessageWidth') || (CONFIG.messageWidth ?? 40);
    const initialSpeed = CONFIG.typingSpeed ?? globalTypingSpeed;

    const styleOptions = CONFIG.styles.map(s =>
        `<option value="${s.value}" ${s.value === CONFIG.style ? 'selected' : ''}>${game.i18n.localize(s.i18nKey) || s.value}</option>`
    ).join('');

    let result = await new Promise((resolve) => {
        new Dialog({
            title: CONFIG.characterName,
            content: `
                <form class="lancer-communicator-dialog">
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.MessageText')}</label>
                        <textarea id="quickMessageInput" rows="4" style="width:100%"></textarea>
                    </div>
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.typingSpeed')} <small style="color:#999;">(${game.i18n.localize('LANCER.Settings.globalTypingSpeed')}: ${globalTypingSpeed})</small></label>
                        <div class="lcm-input-group" style="align-items:center;">
                            <input type="checkbox" id="quick-use-global-speed" checked style="width:auto;margin-right:5px;">
                            <label for="quick-use-global-speed" style="font-weight:normal;font-size:12px;margin-right:10px;">${game.i18n.localize('LANCER.Settings.useGlobalSpeed')}</label>
                        </div>
                        <div class="lcm-input-group" id="quick-typing-speed-row" style="margin-top:5px;opacity:0.5;pointer-events:none;">
                            <input type="range" id="quick-typing-speed-input" min="50" max="180" step="10" value="${initialSpeed}">
                            <span id="quick-typing-speed-display">${initialSpeed}</span>
                        </div>
                    </div>
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.FontSize')}</label>
                        <div class="lcm-input-group">
                            <input type="range" id="quick-font-size-input" min="10" max="32" step="1" value="${defaultFontSize}">
                            <span id="quick-font-size-display">${defaultFontSize}px</span>
                        </div>
                    </div>
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.MessageWidth')}</label>
                        <div class="lcm-input-group">
                            <input type="range" id="quick-message-width-input" min="20" max="90" step="5" value="${defaultMessageWidth}">
                            <span id="quick-message-width-display">${defaultMessageWidth}%</span>
                        </div>
                    </div>
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.MessageStyle')}</label>
                        <select id="quick-style-select">${styleOptions}</select>
                    </div>
                </form>
            `,
            buttons: {
                send: {
                    icon: '',
                    label: game.i18n.localize('LANCER.Settings.Send'),
                    callback: (html) => {
                        const form = html[0];
                        const message = form.querySelector('#quickMessageInput').value;
                        const useGlobalSpeed = form.querySelector('#quick-use-global-speed').checked;
                        const typingSpeed = useGlobalSpeed ? null : Number(form.querySelector('#quick-typing-speed-input').value);
                        const fontSize = Number(form.querySelector('#quick-font-size-input').value);
                        const messageWidth = Number(form.querySelector('#quick-message-width-input').value);
                        const style = form.querySelector('#quick-style-select').value;
                        resolve({ message, typingSpeed, fontSize, messageWidth, style });
                    }
                },
                cancel: {
                    icon: '',
                    label: game.i18n.localize('LANCER.Settings.Cancel'),
                    callback: () => resolve(null)
                }
            },
            default: 'send',
            render: (html) => {
                const dialog = html[0];

                // Обработчик чекбокса глобальной скорости
                const useGlobalCheckbox = dialog.querySelector('#quick-use-global-speed');
                const typingSpeedRow = dialog.querySelector('#quick-typing-speed-row');
                const typingSpeedInput = dialog.querySelector('#quick-typing-speed-input');
                const typingSpeedDisplay = dialog.querySelector('#quick-typing-speed-display');

                useGlobalCheckbox.addEventListener('change', () => {
                    const useGlobal = useGlobalCheckbox.checked;
                    typingSpeedRow.style.opacity = useGlobal ? '0.5' : '1';
                    typingSpeedRow.style.pointerEvents = useGlobal ? 'none' : 'auto';
                });

                typingSpeedInput.addEventListener('input', () => {
                    typingSpeedDisplay.textContent = typingSpeedInput.value;
                });

                // Обработчик размера шрифта
                const fontSizeInput = dialog.querySelector('#quick-font-size-input');
                const fontSizeDisplay = dialog.querySelector('#quick-font-size-display');
                fontSizeInput.addEventListener('input', () => {
                    fontSizeDisplay.textContent = fontSizeInput.value + 'px';
                });

                // Обработчик ширины окна сообщения
                const messageWidthInput = dialog.querySelector('#quick-message-width-input');
                const messageWidthDisplay = dialog.querySelector('#quick-message-width-display');
                messageWidthInput.addEventListener('input', () => {
                    messageWidthDisplay.textContent = messageWidthInput.value + '%';
                });
            },
            close: () => resolve(null)
        }, { classes: ['dialog', 'lancer-communicator-dialog'] }).render(true);
    });

    if (result && result.message && result.message.trim()) {
        game.modules.get(MODULE).api.sendCommunicatorMessage(
            CONFIG.characterName,
            CONFIG.portraitPath,
            result.message,
            CONFIG.soundPath,
            CONFIG.voiceoverPath,
            CONFIG.imagePath,
            result.style,
            result.fontSize,
            CONFIG.fontFamily,
            result.typingSpeed,
            result.messageWidth,
            null,
            CONFIG.postImageToChat
        );
    }
}

export class LancerCommunicator {
    /** Кэшированные настройки модуля */
    static settings = {
        globalTypingSpeed: 130,
        typingSpeed: null, // null означает использование глобальной скорости
        voiceVolume: 0.3,
        fontFamily: 'MOSCOW2024',
        enableTextShake: true,
        globalMessageWidth: 40,
        debugMode: false
    };

    /** Текущее активное аудио (для прерывания при новом сообщении) */
    static currentAudio = null;

    /** Текущий контейнер сообщения */
    static currentContainer = null;

    /** Токен текущего сообщения — по нему цикл печати узнаёт, что его прервали */
    static _currentToken = null;

    /** Список сохранённых сообщений для экспорта */
    static savedMessages = [];

    /** Список доступных шрифтов для диалога */
    static FONTS = [
        'MOSCOW2024',
        'Orbitron',
        'Share Tech Mono',
        'Chakra Petch',
        'Space Mono',
        'Handjet',
        'Undertale',
        'TeletactileRus',
        'Kereru',
        'Serif',
        'Sans-serif'
    ];

    /** Список доступных стилей сообщения */
    static STYLES = [
        { value: 'green', i18nKey: 'LANCER.Settings.MSGStyleGr' },
        { value: 'blue', i18nKey: 'LANCER.Settings.MSGStyleBl' },
        { value: 'yellow', i18nKey: 'LANCER.Settings.MSGStyleYe' },
        { value: 'red', i18nKey: 'LANCER.Settings.MSGStyleRe' },
        { value: 'damaged', i18nKey: 'LANCER.Settings.MSGStyleDm' },
        { value: 'undertale', i18nKey: 'LANCER.Settings.MSGStyleUn' }
    ];

    /** Заглавная буква (латиница или кириллица) */
    static _UPPER = /[A-ZА-Я]/;

    /** Тег <br> в позиции lastIndex (липкий поиск) */
    static _BR_AT = /<br\s*\/?>/iy;

    /** Тег <br> непосредственно перед текущим символом */
    static _BR_END = /<br\s*\/?>\s*$/i;

    /** Цветовые пресеты стилей для предпросмотра в диалоге */
    static _PREVIEW_PRESETS = {
        green: { color: 'green', border: '1px solid #03FB8D', boxShadow: '0 0 5px rgba(3,251,141,0.5)', bg: 'rgba(0,255,0,0.1)' },
        blue: { color: '#00A4FF', border: '1px solid #00A4FF', boxShadow: '0 0 5px rgba(0,164,255,0.5)', bg: 'rgba(0,0,255,0.1)' },
        red: { color: '#FF0000', border: '1px solid #FF0000', boxShadow: '0 0 5px rgba(255,0,0,0.5)', bg: 'rgba(255,0,0,0.1)' },
        yellow: { color: '#FFD700', border: '1px solid #FFD700', boxShadow: '0 0 5px rgba(255,215,0,0.5)', bg: 'rgba(255,255,0,0.1)' },
        damaged: { color: 'darkred', border: '1px solid maroon', boxShadow: '0 0 5px rgba(255,0,0,0.5)', bg: 'rgba(128,0,0,0.1)' },
        undertale: { color: 'white', border: '2px solid white', boxShadow: '0 0 10px rgba(255,255,255,0.5)', bg: 'rgba(0,0,0,0.95)' }
    };

    /** Цветовые пресеты стилей для карточки сообщения в чате */
    static _CHAT_PRESETS = {
        green: {
            nameColor: '#03FB8D', textColor: 'green',
            border: '1px solid #03FB8D',
            shadow: '0 0 15px rgba(3,251,141,0.8)',
            portraitBorder: '1px solid #03FB8D',
            portraitShadow: '0 0 10px rgba(3,251,141,0.5)'
        },
        blue: {
            nameColor: '#00A4FF', textColor: '#00A4FF',
            border: '1px solid #00A4FF',
            shadow: '0 0 15px rgba(0,164,255,0.8)',
            portraitBorder: '1px solid #00A4FF',
            portraitShadow: '0 0 10px rgba(0,164,255,0.5)'
        },
        yellow: {
            nameColor: '#FFD700', textColor: '#FFD700',
            border: '1px solid #FFD700',
            shadow: '0 0 15px rgba(255,215,0,0.8)',
            portraitBorder: '1px solid #FFD700',
            portraitShadow: '0 0 10px rgba(255,215,0,0.5)'
        },
        red: {
            nameColor: '#FF0000', textColor: '#FF0000',
            border: '1px solid #FF0000',
            shadow: '0 0 15px rgba(255,0,0,0.8)',
            portraitBorder: '1px solid #FF0000',
            portraitShadow: '0 0 10px rgba(255,0,0,0.5)'
        },
        damaged: {
            nameColor: '#FF2222', textColor: '#FF4444',
            border: '2px solid darkred',
            shadow: '0 0 15px rgba(255,0,0,0.8)',
            portraitBorder: '2px solid darkred',
            portraitShadow: '0 0 5px rgba(255,0,0,0.3), 1px 1px 3px rgba(255,0,0,0.2)',
            nameShadow: '1px 1px 2px rgba(255,0,0,0.5)',
            textShadow: '2px 2px 4px rgba(255,0,0,0.5)'
        },
        undertale: {
            nameColor: 'white', textColor: 'white',
            border: '2px solid white',
            shadow: '0 0 10px rgba(255,255,255,0.5)',
            portraitBorder: '2px solid white',
            portraitShadow: '0 0 10px rgba(255,255,0,0.5)'
        }
    };

    /**
     * Выводит отладочное сообщение в консоль, если включен режим дебага
     * @param {string} message - Сообщение для вывода
     * @param {...any} args - Дополнительные аргументы
     */
    static debug(message, ...args) {
        const debugMode = game.settings?.get(MODULE_ID, 'debugMode') ?? false;
        if (debugMode) {
            console.log(`Lancer Communicator | DEBUG | ${message}`, ...args);
        }
    }

    /**
     * Прерывает текущее воспроизводимое сообщение
     */
    static _stopCurrentMessage() {
        // Останавливаем цикл печати — иначе он продолжит звучать и портить ссылки нового сообщения
        if (this._currentToken) {
            this._currentToken.cancelled = true;
            this._currentToken = null;
        }

        // Останавливаем аудио
        if (this.currentAudio) {
            this.currentAudio.pause();
            this.currentAudio.currentTime = 0;
            this.currentAudio = null;
            this.debug('Stopped current audio');
        }

        // Удаляем контейнер
        if (this.currentContainer) {
            this.currentContainer.remove();
            this.currentContainer = null;
            this.debug('Removed current container');
        }
    }

    /**
     * Инициализирует слушателей сокетов для коммуникации между клиентами
     */
    static initSocketListeners() {
        if (!game.socket) return;

        this._cacheSettings();

        game.socket.on('module.lancer-communicator', (payload) => {
            if (payload?.type === 'showMessage' && payload.data?.characterName) {
                this.savedMessages.push({
                    ...payload.data,
                    timestamp: payload.data.timestamp || new Date().toISOString()
                });
                this.showCommunicatorMessage(payload.data).catch(console.error);
            }
        });

        this.debug('Socket listeners initialized');
    }

    /**
     * Загружает и кэширует настройки модуля
     */
    static _cacheSettings() {
        this.settings.globalTypingSpeed = game.settings.get(MODULE_ID, 'globalTypingSpeed') ?? 130;
        this.settings.voiceVolume = game.settings.get(MODULE_ID, 'voiceVolume') ?? 0.3;
        this.settings.fontFamily = game.settings.get(MODULE_ID, 'fontFamily') || 'MOSCOW2024';
        this.settings.enableTextShake = game.settings.get(MODULE_ID, 'enableTextShake') ?? true;
        this.settings.globalMessageWidth = game.settings.get(MODULE_ID, 'globalMessageWidth') ?? 40;
        this.settings.debugMode = game.settings.get(MODULE_ID, 'debugMode') ?? false;
        this.debug('Settings cached:', this.settings);
    }

    /**
     * Возвращает эффективную скорость печати (из параметра или глобальную)
     * @param {number|null} typingSpeed - Указанная скорость или null для использования глобальной
     * @returns {number}
     */
    static _getEffectiveTypingSpeed(typingSpeed) {
        const effective = typingSpeed ?? this.settings.globalTypingSpeed;
        this.debug(`Effective typing speed: ${effective} (param: ${typingSpeed}, global: ${this.settings.globalTypingSpeed})`);
        return effective;
    }

    // ─── DOM HELPERS ───────────────────────────────────────────────

    /**
     * Безопасно извлекает значение элемента формы
     * @param {HTMLFormElement} form - Форма
     * @param {string} selector - CSS селектор
     * @returns {string}
     */
    static _getFormValue(form, selector) {
        return form.querySelector(selector)?.value ?? '';
    }

    /**
     * Экранирует HTML-спецсимволы для безопасной вставки в innerHTML и в атрибуты.
     * Кавычки экранируются тоже: результат вставляется в value="", src="", alt=""
     * @param {string} str
     * @returns {string}
     */
    static _escapeHtml(str) {
        return String(str ?? '').replace(/[&<>"']/g, ch => HTML_ESCAPES[ch]);
    }

    /**
     * Вычищает символы, способные разорвать CSS-строку в атрибуте style
     * @param {string} str
     * @returns {string}
     */
    static _cssString(str) {
        return String(str ?? '').replace(/["'\\<>]/g, '');
    }

    /**
     * Возвращает длину тега <br> (<br>, <br/>, <BR > …) в позиции index либо 0
     * @param {string} text - Исходный текст
     * @param {number} index - Позиция
     * @returns {number}
     */
    static _brLengthAt(text, index) {
        this._BR_AT.lastIndex = index;
        return this._BR_AT.test(text) ? this._BR_AT.lastIndex - index : 0;
    }

    /**
     * Определяет, является ли символ в позиции index заглавной буквой, которую нужно «трясти»:
     * не в начале предложения либо в составе слова КАПСОМ.
     * Используется и эффектом печатной машинки, и карточкой в чате — логика общая.
     * @param {string} text - Исходный текст
     * @param {number} index - Позиция символа
     * @returns {boolean}
     */
    static _shouldShakeAt(text, index) {
        if (!this._UPPER.test(text[index])) return false;

        const previousChars = text.substring(Math.max(0, index - 20), index);
        const prevChar = index > 0 ? text[index - 1] : '';
        const nextChar = index + 1 < text.length ? text[index + 1] : '';

        const isPeriodBefore = /[\.\!\?]\s*$/.test(previousChars);
        const isBrBefore = this._BR_END.test(previousChars);
        const isNewlineBefore = previousChars.includes('\n');
        const isStartOfSentence = index === 0
            || isPeriodBefore
            || isBrBefore
            || (isNewlineBefore && !/\S/.test(previousChars.substring(previousChars.lastIndexOf('\n'))));

        const isPartOfAllCaps = this._UPPER.test(nextChar)
            || (nextChar === ' ' && this._UPPER.test(prevChar));

        return !isStartOfSentence || isPartOfAllCaps;
    }

    /**
     * Извлекает данные формы из диалога настроек коммуникатора
     * @param {HTMLFormElement} form
     * @returns {Object} Данные формы
     */
    static _extractFormData(form) {
        const typingSpeedInput = form.querySelector('#typing-speed-input');
        const typingSpeedValue = typingSpeedInput ? Number(typingSpeedInput.value) : null;
        const useGlobalSpeed = form.querySelector('#use-global-speed')?.checked ?? false;

        return {
            characterName: this._getFormValue(form, '#character-name'),
            portraitPath: this._getFormValue(form, '#portrait-path'),
            message: this._getFormValue(form, '#message-input'),
            soundPath: this._getFormValue(form, '#sound-path'),
            voiceoverPath: this._getFormValue(form, '#voiceover-path'),
            imagePath: this._getFormValue(form, '#image-path'),
            style: this._getFormValue(form, '#message-style'),
            fontFamily: this._getFormValue(form, '#font-family'),
            fontSize: Number(this._getFormValue(form, '#font-size-input')) || 14,
            typingSpeed: useGlobalSpeed ? null : typingSpeedValue,
            messageWidth: Number(this._getFormValue(form, '#message-width-input')) || 40,
            postToChat: form.querySelector('#post-to-chat')?.checked ?? game.settings.get(MODULE_ID, 'postToChat'),
            postImageToChat: form.querySelector('#post-image-to-chat')?.checked ?? game.settings.get(MODULE_ID, 'postImageToChat')
        };
    }

    /**
     * Валидирует данные формы для отправки сообщения
     * @param {Object} data - Данные формы
     * @param {boolean} requireMessage - Требовать ли наличие сообщения
     * @returns {boolean} Валидны ли данные
     */
    static _validateFormData(data, requireMessage = true) {
        if (!data.characterName.trim()) {
            ui.notifications.warn(game.i18n.localize('LANCER.Settings.Warnings.NoCharacterName'));
            return false;
        }
        if (!data.portraitPath) {
            data.portraitPath = 'icons/svg/mystery-man.svg';
        }
        if (requireMessage && !data.message.trim() && !data.imagePath) {
            ui.notifications.warn(game.i18n.localize('LANCER.Settings.Warnings.NoMessage'));
            return false;
        }
        return true;
    }

    /**
     * Проверяет, существует ли макрос с указанным именем
     * @param {string} name - Имя макроса
     * @returns {boolean}
     */
    static _isMacroNameTaken(name) {
        return game.macros.some(m => m.name === name);
    }

    /**
     * Открывает библиотеку файлов Foundry.
     * Используется namespaced-класс: глобальный FilePicker объявлен устаревшим с V13
     * @param {'image'|'audio'} type - Тип файла
     * @param {string} current - Текущий путь
     * @param {Function} callback - Обработчик выбранного пути
     */
    static _pickFile(type, current, callback) {
        const Picker = foundry.applications.apps?.FilePicker;
        const FilePickerClass = Picker?.implementation ?? Picker ?? FilePicker;
        new FilePickerClass({ type, current, callback }).browse();
    }

    /**
     * Настраивает обработчики FilePicker для поля пути и соседних кнопок select-* / clear-*
     * @param {HTMLInputElement} input - Поле ввода пути
     * @param {'image'|'audio'} type - Тип файла
     * @returns {void}
     */
    static _setupFilePicker(input, type) {
        const selectBtn = input.parentElement.querySelector('[id^="select-"]');
        const clearBtn = input.parentElement.querySelector('[id^="clear-"]');

        if (selectBtn) {
            selectBtn.addEventListener('click', () => {
                this._pickFile(type, input.value, async (path) => {
                    if (await this._validateFile(path)) {
                        input.value = path;
                    } else {
                        ui.notifications.warn(game.i18n.localize('LANCER.Settings.Warnings.FileNotFound'));
                    }
                });
            });
        }

        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                input.value = '';
            });
        }
    }

    /**
     * Вычисляет скорость печати на основе длительности аудиофайла и длины текста
     * @param {number} audioDuration - Длительность аудио в секундах
     * @param {number} textLength - Длина текста в символах
     * @returns {number} - Скорость печати (0-180)
     */
    static _calculateTypingSpeedFromAudio(audioDuration, textLength) {
        if (audioDuration <= 0 || textLength <= 0) {
            return this.settings.globalTypingSpeed;
        }

        // Вычисляем задержку на символ в мс
        const delayPerChar = (audioDuration * 1000) / textLength;
        this.debug(`Auto speed calculation: audio=${audioDuration}s, text=${textLength} chars, delay=${delayPerChar}ms/char`);

        // Базовая формула: delay = baseDelay - typingSpeed
        // baseDelay примерно 200 для обычных символов
        // Нам нужно: typingSpeed = baseDelay - delayPerChar
        // Но учитываем, что знаки препинания дают большую задержку
        const baseDelay = 200;
        let calculatedSpeed = Math.round(baseDelay - delayPerChar);

        // Ограничиваем диапазон
        calculatedSpeed = Math.max(50, Math.min(180, calculatedSpeed));

        this.debug(`Calculated typing speed: ${calculatedSpeed}`);
        return calculatedSpeed;
    }

    /**
     * Получает длительность аудиофайла
     * @param {string} audioPath - Путь к аудиофайлу
     * @returns {Promise<number>} - Длительность в секундах
     */
    static async _getAudioDuration(audioPath) {
        return new Promise((resolve, reject) => {
            const audio = new Audio(audioPath);

            const onLoadedMetadata = () => {
                cleanup();
                const duration = audio.duration;
                this.debug(`Audio duration loaded: ${duration}s for ${audioPath}`);
                resolve(duration);
            };

            const onError = (e) => {
                cleanup();
                this.debug(`Failed to load audio: ${audioPath}`, e);
                reject(new Error('Failed to load audio'));
            };

            const cleanup = () => {
                clearTimeout(timer);
                audio.removeEventListener('loadedmetadata', onLoadedMetadata);
                audio.removeEventListener('error', onError);
            };

            audio.addEventListener('loadedmetadata', onLoadedMetadata, { once: true });
            audio.addEventListener('error', onError, { once: true });

            // Устанавливаем таймаут
            const timer = setTimeout(() => {
                cleanup();
                reject(new Error('Audio loading timeout'));
            }, 5000);
        });
    }

    // ─── DIALOG ────────────────────────────────────────────────────

    /**
     * Открывает диалоговое окно настроек коммуникатора
     */
    static async openCommunicatorSettings() {
        this._cacheSettings();

        // Без активной сцены canvas.tokens недоступен (например, при открытии через /lcm)
        const selectedToken = canvas.tokens?.controlled?.[0];
        const lastPortrait = game.settings.get(MODULE_ID, 'lastPortrait');
        let lastCharacterName = game.settings.get(MODULE_ID, 'lastCharacterName');
        const lastSound = game.settings.get(MODULE_ID, 'lastSound');
        const lastVoiceover = game.settings.get(MODULE_ID, 'lastVoiceover');
        const lastImage = game.settings.get(MODULE_ID, 'lastImage');
        const lastStyle = game.settings.get(MODULE_ID, 'lastMessageStyle');
        const fontSize = game.settings.get(MODULE_ID, 'messageFontSize');
        const lastTypingSpeed = game.settings.get(MODULE_ID, 'lastTypingSpeed');
        const globalTypingSpeed = this.settings.globalTypingSpeed;
        const lastMessageWidth = game.settings.get(MODULE_ID, 'lastMessageWidth');
        const globalMessageWidth = this.settings.globalMessageWidth;

        if (selectedToken) {
            lastCharacterName = selectedToken.name;
        }

        const escapedCharName = this._escapeHtml(lastCharacterName || '');
        const escapedPortrait = this._escapeHtml(lastPortrait || '');

        const fontOptions = this.FONTS.map(f =>
            `<option value="${f}" ${this.settings.fontFamily === f ? 'selected' : ''}>${f}</option>`
        ).join('');

        const styleOptions = this.STYLES.map(s =>
            `<option value="${s.value}" ${lastStyle === s.value ? 'selected' : ''}>${game.i18n.localize(s.i18nKey) || s.value}</option>`
        ).join('');

        const typingSpeedValue = lastTypingSpeed ?? globalTypingSpeed;
        const useGlobalSpeed = lastTypingSpeed === null;

        new Dialog({
            title: game.i18n.localize('LANCER.Settings.CommunicatorSettings'),
            content: `
                <form class="lancer-communicator-dialog grid-2">
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.CharacterName')}</label>
                        <input type="text" id="character-name" value="${escapedCharName}" placeholder="${game.i18n.localize('LANCER.Settings.CharacterName')}">
                    </div>
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.Portrait')}</label>
                        <div class="lcm-input-group">
                            <input type="text" id="portrait-path" value="${escapedPortrait}" placeholder="${game.i18n.localize('LANCER.Settings.EnterPortraitURL')}">
                            <button type="button" id="select-portrait">${game.i18n.localize('LANCER.Settings.SelectFromLibrary')}</button>
                        </div>
                        <small class="lcm-hint">${game.i18n.localize('LANCER.Settings.PortraitHint')}</small>
                    </div>
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.MessageText')}</label>
                        <textarea id="message-input" rows="4" placeholder="${game.i18n.localize('LANCER.Settings.MessageText')}"></textarea>
                    </div>
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.SoundSelect')}</label>
                        <div class="lcm-input-group">
                            <input type="text" id="sound-path" value="${this._escapeHtml(lastSound || '')}" readonly placeholder="${game.i18n.localize('LANCER.Settings.SelectSound')}">
                            <button type="button" id="select-sound">${game.i18n.localize('LANCER.Settings.SelectSound')}</button>
                            <button type="button" id="clear-sound">${game.i18n.localize('LANCER.Settings.ClearSound')}</button>
                        </div>
                    </div>
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.VoiceoverSelect')}</label>
                        <div class="lcm-input-group">
                            <input type="text" id="voiceover-path" value="${this._escapeHtml(lastVoiceover || '')}" readonly placeholder="${game.i18n.localize('LANCER.Settings.SelectVoiceover')}">
                            <button type="button" id="select-voiceover">${game.i18n.localize('LANCER.Settings.SelectVoiceover')}</button>
                            <button type="button" id="clear-voiceover">${game.i18n.localize('LANCER.Settings.ClearVoiceover')}</button>
                        </div>
                    </div>
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.ImageSelect')}</label>
                        <div class="lcm-input-group">
                            <input type="text" id="image-path" value="${this._escapeHtml(lastImage || '')}" readonly placeholder="${game.i18n.localize('LANCER.Settings.SelectImage')}">
                            <button type="button" id="select-image">${game.i18n.localize('LANCER.Settings.SelectImage')}</button>
                            <button type="button" id="clear-image">${game.i18n.localize('LANCER.Settings.ClearImage')}</button>
                        </div>
                    </div>
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.typingSpeed')} <small style="color:#999;">(${game.i18n.localize('LANCER.Settings.globalTypingSpeed')}: ${globalTypingSpeed})</small></label>
                        <div class="lcm-input-group" style="align-items:center;">
                            <input type="checkbox" id="use-global-speed" ${useGlobalSpeed ? 'checked' : ''}>
                            <label for="use-global-speed" style="font-weight:normal;font-size:12px;margin-bottom:0;">${game.i18n.localize('LANCER.Settings.useGlobalSpeed')}</label>
                        </div>
                        <div class="lcm-input-group" id="typing-speed-row" style="margin-top:5px;${useGlobalSpeed ? 'opacity:0.5;pointer-events:none;' : ''}">
                            <input type="range" id="typing-speed-input" min="50" max="180" step="10" value="${typingSpeedValue}">
                            <span id="typing-speed-display">${typingSpeedValue}</span>
                            <button type="button" id="auto-speed-btn" style="margin-left:5px;padding:2px 8px;font-size:11px;" title="${game.i18n.localize('LANCER.Settings.autoSpeedHint')}">${game.i18n.localize('LANCER.Settings.autoSpeed')}</button>
                        </div>
                        <small class="lcm-hint">${game.i18n.localize('LANCER.Settings.typingSpeedHint')}</small>
                    </div>
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.FontFamily')}</label>
                        <select id="font-family">${fontOptions}</select>
                    </div>
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.FontSize')}</label>
                        <div class="lcm-input-group">
                            <input type="range" id="font-size-input" min="10" max="32" step="1" value="${fontSize}">
                            <span id="font-size-display">${fontSize}px</span>
                        </div>
                    </div>
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.MessageWidth')}</label>
                        <div class="lcm-input-group">
                            <input type="range" id="message-width-input" min="20" max="90" step="5" value="${lastMessageWidth ?? globalMessageWidth ?? 40}">
                            <span id="message-width-display">${lastMessageWidth ?? globalMessageWidth ?? 40}%</span>
                        </div>
                    </div>
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.MessageStyle')}</label>
                        <select id="message-style">${styleOptions}</select>
                    </div>
                    <div class="lcm-form-group lcm-post-to-chat-row">
                        <label class="lcm-toggle-label">
                            <input type="checkbox" id="post-to-chat" ${game.settings.get(MODULE_ID, 'postToChat') ? 'checked' : ''}>
                            <span>${game.i18n.localize('LANCER.Settings.PostToChat')}</span>
                        </label>
                        <small class="lcm-hint">${game.i18n.localize('LANCER.Settings.PostToChatHint')}</small>
                    </div>
                    <div class="lcm-form-group lcm-post-to-chat-row">
                        <label class="lcm-toggle-label">
                            <input type="checkbox" id="post-image-to-chat" ${game.settings.get(MODULE_ID, 'postImageToChat') ? 'checked' : ''}>
                            <span>${game.i18n.localize('LANCER.Settings.PostImageToChat')}</span>
                        </label>
                        <small class="lcm-hint">${game.i18n.localize('LANCER.Settings.PostImageToChatHint')}</small>
                    </div>
                </form>
                <div id="style-preview" class="lcm-form-group" style="margin-top: 15px;"></div>
            `,
            buttons: {
                send: {
                    icon: '',
                    label: game.i18n.localize('LANCER.Settings.Send'),
                    callback: (html) => {
                        const data = this._extractFormData(html[0].querySelector('form'));
                        if (!this._validateFormData(data)) return false;

                        this._saveDialogSettings(data);
                        this.sendCommunicatorMessage(
                            data.characterName, data.portraitPath, data.message,
                            data.soundPath, data.voiceoverPath, data.imagePath, data.style,
                            data.fontSize, data.fontFamily, data.typingSpeed,
                            data.messageWidth, data.postToChat, data.postImageToChat
                        );
                    }
                },
                macro: {
                    icon: '',
                    label: game.i18n.localize('LANCER.Settings.CreateMacro'),
                    callback: async (html) => {
                        const data = this._extractFormData(html[0].querySelector('form'));
                        if (!this._validateFormData(data)) return false;

                        if (this._isMacroNameTaken(data.characterName)) {
                            ui.notifications.warn(game.i18n.localize('LANCER.Settings.Warnings.MacroAlreadyExists'));
                            return false;
                        }

                        await this.createCommunicatorMacro(
                            data.characterName, data.portraitPath, data.message,
                            data.soundPath, data.voiceoverPath, data.imagePath, data.style,
                            data.fontSize, data.fontFamily, data.typingSpeed, data.messageWidth, data.postImageToChat
                        );
                    }
                },
                quickMacro: {
                    icon: '',
                    label: game.i18n.localize('LANCER.Settings.CreateQuickMacro'),
                    callback: async (html) => {
                        const data = this._extractFormData(html[0].querySelector('form'));
                        if (!this._validateFormData(data, false)) return false;

                        if (this._isMacroNameTaken(`${data.characterName} Quick`)) {
                            ui.notifications.warn(game.i18n.localize('LANCER.Settings.Warnings.MacroAlreadyExists'));
                            return false;
                        }

                        await this.createQuickCommunicatorMacro(
                            data.characterName, data.portraitPath, data.soundPath,
                            data.voiceoverPath, data.imagePath, data.style, data.fontSize, data.fontFamily, data.typingSpeed, data.messageWidth, data.postImageToChat
                        );
                    }
                },
                cancel: {
                    icon: '',
                    label: game.i18n.localize('LANCER.Settings.Cancel')
                }
            },
            default: 'send',
            render: (html) => this._renderDialogHandlers(html),
            close: (html) => this._closeDialogHandler(html)
        }, { width: 900, height: 700, classes: ['dialog', 'lancer-communicator-dialog'] }).render(true);
    }

    /**
     * Настраивает обработчики событий внутри диалога
     * @param {jQuery} html - jQuery-обёртка диалога
     */
    static _renderDialogHandlers(html) {
        const dialog = html[0];

        // FilePicker для портрета, звука, озвучки и картинки
        this._setupFilePicker(dialog.querySelector('#portrait-path'), 'image');
        this._setupFilePicker(dialog.querySelector('#sound-path'), 'audio');
        this._setupFilePicker(dialog.querySelector('#voiceover-path'), 'audio');
        this._setupFilePicker(dialog.querySelector('#image-path'), 'image');

        // Обработчик чекбокса "Использовать глобальную скорость"
        const useGlobalCheckbox = dialog.querySelector('#use-global-speed');
        const typingSpeedRow = dialog.querySelector('#typing-speed-row');
        const typingSpeedInput = dialog.querySelector('#typing-speed-input');
        const typingSpeedDisplay = dialog.querySelector('#typing-speed-display');

        const setUseGlobalSpeed = (useGlobal) => {
            typingSpeedRow.style.opacity = useGlobal ? '0.5' : '1';
            typingSpeedRow.style.pointerEvents = useGlobal ? 'none' : 'auto';
        };
        useGlobalCheckbox.addEventListener('change', () => setUseGlobalSpeed(useGlobalCheckbox.checked));

        // Обновление отображения скорости печати
        typingSpeedInput.addEventListener('input', () => {
            typingSpeedDisplay.textContent = typingSpeedInput.value;
        });

        // Кнопка "Авто" для автоматического расчёта скорости
        const autoSpeedBtn = dialog.querySelector('#auto-speed-btn');
        const voiceoverInput = dialog.querySelector('#voiceover-path');
        const messageInput = dialog.querySelector('#message-input');
        const autoSpeedLabel = game.i18n.localize('LANCER.Settings.autoSpeed');

        autoSpeedBtn.addEventListener('click', async () => {
            const voiceoverPath = voiceoverInput.value;
            const messageText = messageInput.value;

            if (!voiceoverPath) {
                ui.notifications.warn(game.i18n.localize('LANCER.Settings.Warnings.NoVoiceoverForAuto'));
                return;
            }

            if (!messageText || messageText.trim().length === 0) {
                ui.notifications.warn(game.i18n.localize('LANCER.Settings.Warnings.NoMessageForAuto'));
                return;
            }

            try {
                autoSpeedBtn.disabled = true;
                autoSpeedBtn.textContent = '...';

                const duration = await this._getAudioDuration(voiceoverPath);

                // Проверка минимальной длительности озвучки (3 секунды)
                if (duration < 3) {
                    ui.notifications.warn(game.i18n.localize('LANCER.Settings.Warnings.VoiceoverTooShort'));
                    return;
                }

                const textLength = messageText.trim().length;
                const calculatedSpeed = this._calculateTypingSpeedFromAudio(duration, textLength);

                // Снимаем галочку "Использовать глобальную скорость" и устанавливаем вычисленную
                useGlobalCheckbox.checked = false;
                setUseGlobalSpeed(false);
                typingSpeedInput.value = calculatedSpeed;
                typingSpeedDisplay.textContent = calculatedSpeed;

                this.debug(`Auto speed set to ${calculatedSpeed} based on ${duration}s audio and ${textLength} chars`);
            } catch (error) {
                this.debug('Failed to calculate auto speed:', error);
                ui.notifications.warn(game.i18n.localize('LANCER.Settings.Warnings.AutoSpeedFailed'));
            } finally {
                autoSpeedBtn.disabled = false;
                autoSpeedBtn.textContent = autoSpeedLabel;
            }
        });

        // Предпросмотр стилей
        const styleSelect = dialog.querySelector('#message-style');
        const preview = dialog.querySelector('#style-preview');

        const updatePreview = () => {
            const selectedStyle = styleSelect.value;
            preview.innerHTML = '';

            const previewContent = document.createElement('div');
            previewContent.className = `lcm-communicator-container style-${selectedStyle}`;
            previewContent.style.cssText = 'padding:10px;border-radius:5px;margin:10px 0;display:flex;';
            previewContent.innerHTML = `
                <div style="flex-shrink:0;width:50px;height:50px;background:#555;border-radius:5px;margin-right:10px"></div>
                <div style="flex-grow:1;font-family:var(--message-font);font-size:var(--message-font-size);">
                    ${game.i18n.localize('LANCER.Settings.MessageStyle')} - ${styleSelect.options[styleSelect.selectedIndex].text}
                </div>
            `;

            const preset = this._PREVIEW_PRESETS[selectedStyle] || this._PREVIEW_PRESETS.green;
            previewContent.style.color = preset.color;
            previewContent.style.border = preset.border;
            previewContent.style.boxShadow = preset.boxShadow;
            previewContent.style.backgroundColor = preset.bg;

            if (selectedStyle === 'damaged') {
                previewContent.style.animation = 'shake-border 0.7s infinite';
            }

            preview.appendChild(previewContent);
        };

        styleSelect.addEventListener('change', updatePreview);
        updatePreview();

        // CSS-переменные предпросмотра меняются на самом диалоге, а не на :root,
        // чтобы отменённые изменения не оставались в остальном интерфейсе
        const fontFamilySelect = dialog.querySelector('#font-family');
        fontFamilySelect.addEventListener('change', () => {
            dialog.style.setProperty('--message-font', fontFamilySelect.value);
            updatePreview();
        });

        // Обновление отображения размера шрифта
        const fontSizeInput = dialog.querySelector('#font-size-input');
        const fontSizeDisplay = dialog.querySelector('#font-size-display');
        fontSizeInput.addEventListener('input', () => {
            const size = Number(fontSizeInput.value);
            fontSizeDisplay.textContent = `${size}px`;
            dialog.style.setProperty('--message-font-size', `${size}px`);
        });

        // Обновление отображения ширины окна сообщения
        const messageWidthInput = dialog.querySelector('#message-width-input');
        const messageWidthDisplay = dialog.querySelector('#message-width-display');
        messageWidthInput.addEventListener('input', () => {
            const width = Number(messageWidthInput.value);
            messageWidthDisplay.textContent = `${width}%`;
            dialog.style.setProperty('--message-width', `${width}%`);
            dialog.style.setProperty('--message-left', `${(100 - width) / 2}%`);
        });
    }

    /**
     * Сохраняет настройки из диалога
     * @param {Object} data - Данные формы
     */
    static _saveDialogSettings(data) {
        game.settings.set(MODULE_ID, 'lastCharacterName', data.characterName);
        game.settings.set(MODULE_ID, 'lastPortrait', data.portraitPath);
        game.settings.set(MODULE_ID, 'lastSound', data.soundPath);
        game.settings.set(MODULE_ID, 'lastImage', data.imagePath);
        game.settings.set(MODULE_ID, 'lastMessageStyle', data.style);
        game.settings.set(MODULE_ID, 'fontFamily', data.fontFamily);
        game.settings.set(MODULE_ID, 'lastTypingSpeed', data.typingSpeed);
        game.settings.set(MODULE_ID, 'lastMessageWidth', data.messageWidth);
    }

    /**
     * Обработчик закрытия диалога — сохраняет настройки
     * @param {jQuery} html - jQuery-обёртка диалога
     */
    static _closeDialogHandler(html) {
        const formElement = html[0]?.querySelector('form');
        if (!formElement) return;

        const fontSize = Number(formElement.querySelector('#font-size-input')?.value || 14);
        if (fontSize >= 10 && fontSize <= 32) {
            game.settings.set(MODULE_ID, 'messageFontSize', fontSize)
                .catch(err => console.error('Lancer Communicator | Error saving font size:', err));
        }

        const messageWidth = Number(formElement.querySelector('#message-width-input')?.value || 40);
        if (messageWidth >= 20 && messageWidth <= 90) {
            game.settings.set(MODULE_ID, 'lastMessageWidth', messageWidth)
                .catch(err => console.error('Lancer Communicator | Error saving message width:', err));
        }

        const voiceoverPath = this._getFormValue(formElement, '#voiceover-path');
        game.settings.set(MODULE_ID, 'lastVoiceover', voiceoverPath);

        const postImageToChat = formElement.querySelector('#post-image-to-chat')?.checked;
        if (postImageToChat !== undefined) game.settings.set(MODULE_ID, 'postImageToChat', postImageToChat);
    }

    // ─── MESSAGING ─────────────────────────────────────────────────

    /**
     * Отправляет сообщение коммуникатора всем подключённым клиентам
     * @param {string} characterName - Имя персонажа
     * @param {string} portraitPath - Путь к изображению портрета
     * @param {string} message - Текст сообщения
     * @param {string} soundPath - Путь к звуковому файлу (опционально)
     * @param {string} voiceoverPath - Путь к файлу озвучки (опционально)
     * @param {string} imagePath - Путь к прикреплённому изображению (опционально)
     * @param {string} style - Стиль сообщения
     * @param {number} fontSize - Размер шрифта в пикселях
     * @param {string|null} fontFamily - Семейство шрифта
     * @param {number|null} typingSpeed - Скорость печати (null = глобальная)
     * @param {number|null} messageWidth - Ширина окна в процентах (null = глобальная)
     * @param {boolean|null} postToChat - Дублировать в чат (null = настройка модуля)
     * @param {boolean|null} postImageToChat - Показывать изображение в чате (null = настройка модуля)
     */
    static sendCommunicatorMessage(characterName, portraitPath, message, soundPath = '', voiceoverPath = '', imagePath = '', style = 'green', fontSize = 14, fontFamily = null, typingSpeed = null, messageWidth = null, postToChat = null, postImageToChat = null) {
        const effectiveFont = fontFamily || this.settings.fontFamily;
        const effectiveTypingSpeed = this._getEffectiveTypingSpeed(typingSpeed);
        const effectiveWidth = messageWidth || this.settings.globalMessageWidth || 40;
        const effectivePortrait = portraitPath || 'icons/svg/mystery-man.svg';

        const messageData = {
            characterName,
            portraitPath: effectivePortrait,
            message,
            soundPath,
            voiceoverPath,
            imagePath,
            style,
            fontSize,
            fontFamily: effectiveFont,
            typingSpeed: effectiveTypingSpeed,
            messageWidth: effectiveWidth,
            postImageToChat,
            senderId: game.user.id,
            timestamp: new Date().toISOString()
        };

        this.debug('Sending message:', messageData);

        // Сохраняем сообщение для последующего экспорта
        this.savedMessages.push(messageData);

        // Показываем локально
        this.showCommunicatorMessage(messageData).catch(console.error);
        // Отправляем остальным клиентам
        game.socket.emit('module.lancer-communicator', {
            type: 'showMessage',
            data: messageData
        });
        this._postToChat(messageData, postToChat);
    }

    /**
     * Обрабатывает текст, оборачивая заглавные буквы в span с анимацией тряски.
     * Разметка <br> сохраняется, остальной текст экранируется.
     * @param {string} text - Исходный текст
     * @returns {string} HTML с классами lcm-shake-text
     */
    static _applyTextShake(text) {
        const enableTextShake = game.settings.get(MODULE_ID, 'enableTextShake') ?? true;
        let result = '';

        for (let i = 0; i < text.length;) {
            const brLength = this._brLengthAt(text, i);
            if (brLength) {
                result += '<br>';
                i += brLength;
                continue;
            }

            const char = String.fromCodePoint(text.codePointAt(i));
            const charIndex = i;
            i += char.length;
            result += (enableTextShake && this._shouldShakeAt(text, charIndex))
                ? `<span class="lcm-shake-text">${this._escapeHtml(char)}</span>`
                : this._escapeHtml(char);
        }

        return result;
    }

    /**
     * Отправляет копию сообщения коммуникатора в чат Foundry
     * @param {Object} data - Данные сообщения
     * @param {boolean|null} postToChatOverride - Принудительное включение/отключение (null = настройка)
     */
    static async _postToChat(data, postToChatOverride = null) {
        const enabled = postToChatOverride !== null ? postToChatOverride : game.settings.get(MODULE_ID, 'postToChat');
        if (!enabled) return;

        const { characterName, portraitPath, message, style, fontFamily, imagePath, postImageToChat } = data;

        const p = this._CHAT_PRESETS[style] || this._CHAT_PRESETS.green;
        const font = this._cssString(fontFamily || this.settings.fontFamily);
        const isDamaged = style === 'damaged';
        const nameShadow = p.nameShadow ? `text-shadow:${p.nameShadow};` : '';
        const textShadow = p.textShadow ? `text-shadow:${p.textShadow};` : '';

        const imageHtml = (imagePath && (postImageToChat ?? game.settings.get(MODULE_ID, 'postImageToChat')))
            ? `<div style="margin-top:8px;text-align:center;"><img ${POPOUT_ATTR} src="${this._escapeHtml(imagePath)}" style="max-width:400px; max-height:400px; width:100%; object-fit:contain; border-radius:5px; border:${p.border}; box-shadow:${p.shadow}; cursor:pointer; ${isDamaged ? 'filter:contrast(120%) brightness(110%);' : ''}" alt="Attached Image"></div>`
            : '';

        const content = `<div class="lcm-chat-card${isDamaged ? ' style-damaged' : ''}" style="border:${p.border};box-shadow:${p.shadow};background-color:rgba(0,0,0,0.8);border-radius:5px;padding:8px;display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;align-items:flex-start;gap:10px;">
                <img src="${this._escapeHtml(portraitPath)}" style="width:50px;height:50px;object-fit:cover;border-radius:5px;border:${p.portraitBorder};box-shadow:${p.portraitShadow};flex-shrink:0;${isDamaged ? 'transform:skew(-5deg);filter:contrast(120%) brightness(110%);' : ''}" alt="${this._escapeHtml(characterName)}">
                <div style="flex-grow:1;min-width:0;">
                    <div class="lcm-chat-name" style="font-size:20px;font-weight:bold;color:${p.nameColor};${nameShadow}margin-bottom:4px;text-transform:uppercase;font-family:'${font}',monospace;">${this._escapeHtml(characterName)}</div>
                    <div class="lcm-chat-text" style="color:${p.textColor};${textShadow}font-size:14px;word-wrap:break-word;white-space:pre-wrap;font-family:'${font}',monospace;">${this._applyTextShake(message)}</div>
                </div>
            </div>
            ${imageHtml}
        </div>`;

        try {
            await ChatMessage.create({
                content,
                speaker: { alias: characterName }
            });
            this.debug('Chat message posted');
        } catch (error) {
            console.error('Lancer Communicator | Failed to post chat message:', error);
        }
    }

    /**
     * Отображает анимированное сообщение коммуникатора на экране
     * @param {Object} data - Данные сообщения
     * @returns {Promise<void>}
     */
    static async showCommunicatorMessage(data) {
        const { characterName, portraitPath, message, soundPath, voiceoverPath, imagePath, style, fontSize, fontFamily, typingSpeed, messageWidth } = data;
        const text = String(message ?? '');

        this.debug('Showing message:', { characterName, message: text.substring(0, 50) + '...', typingSpeed });

        // Прерываем текущее сообщение, если оно есть
        this._stopCurrentMessage();

        // Токен текущего сообщения: по нему цикл печати узнаёт, что его прервали
        const token = { cancelled: false };
        this._currentToken = token;

        // Кэшируем настройки, используемые в цикле
        this._cacheSettings();
        const effectiveTypingSpeed = this._getEffectiveTypingSpeed(typingSpeed);
        const { voiceVolume, enableTextShake } = this.settings;

        // Создаём DOM
        const container = document.createElement('div');
        container.id = 'lancer-communicator-message';
        container.className = `top-screen style-${style || 'green'}`;

        container.innerHTML = `
            <div class="lcm-communicator-container">
                <div class="lcm-portrait-container">
                    <img class="lcm-portrait" src="${this._escapeHtml(portraitPath)}" alt="${this._escapeHtml(characterName)}">
                    <div class="lcm-character-name">${this._escapeHtml(characterName)}</div>
                </div>
                <div style="flex-grow:1; display:flex; flex-direction:column; min-width:0;">
                    <div class="lcm-message-text"></div>
                    ${imagePath ? `<img class="lcm-message-image" ${POPOUT_ATTR} src="${this._escapeHtml(imagePath)}" style="display:none; max-width:400px; max-height:400px; object-fit:contain; align-self:flex-start; border-radius:5px; margin-top:10px; cursor:pointer;" alt="Attached Image">` : ''}
                </div>
            </div>
        `;

        document.body.appendChild(container);
        this.currentContainer = container; // Сохраняем ссылку

        const messageTextEl = container.querySelector('.lcm-message-text');

        // CSS-переменные для шрифта и ширины
        if (typeof fontSize === 'number') {
            container.style.setProperty('--message-font-size', `${fontSize}px`);
        }
        container.style.setProperty('--message-font', fontFamily || this.settings.fontFamily);

        const effectiveWidth = messageWidth || this.settings.globalMessageWidth || 40;
        container.style.setProperty('--message-width', `${effectiveWidth}%`);
        container.style.setProperty('--message-left', `${(100 - effectiveWidth) / 2}%`);

        // Предзагрузка аудио
        let soundInstance = null;
        let voiceoverAudio = null; // Отдельная ссылка на озвучку

        if (voiceoverPath) {
            try {
                const clampedVolume = Math.min(voiceVolume + 0.2, 1.0);
                voiceoverAudio = new Audio(voiceoverPath);
                voiceoverAudio.volume = clampedVolume;

                await this._waitForAudio(voiceoverAudio, 5000);
                // За время загрузки могло прийти новое сообщение — тогда это уже неактуально
                if (token.cancelled) return;
                voiceoverAudio.play();
                this.currentAudio = voiceoverAudio; // Сохраняем ссылку на активное аудио
            } catch (error) {
                console.error('Lancer Communicator | Voiceover error:', error);
                voiceoverAudio = null;
            }
        }

        if (soundPath && !voiceoverPath) {
            try {
                soundInstance = new Audio(soundPath);
                await this._waitForAudio(soundInstance, 2000);
                if (token.cancelled) return;
            } catch (error) {
                console.error('Lancer Communicator | Sound preload error:', error);
                soundInstance = null;
            }
        }

        const punctuationPattern = /[\.,!?;:]/;
        const silentCharPattern = /[\s\.,!?;:-]/;

        return new Promise((resolve) => {
            let i = 0;

            const typeWriter = async () => {
                // Сообщение прервано новым — прекращаем печать
                if (token.cancelled) {
                    resolve();
                    return;
                }

                if (i < text.length) {
                    // Перенос строки <br>
                    const brLength = this._brLengthAt(text, i);
                    if (brLength) {
                        messageTextEl.appendChild(document.createElement('br'));
                        i += brLength;
                        setTimeout(typeWriter, Math.max(100 - effectiveTypingSpeed, 10));
                        return;
                    }

                    // Символ берём целиком (в т.ч. суррогатную пару — чтобы эмодзи не рвались)
                    const currentChar = String.fromCodePoint(text.codePointAt(i));
                    const charIndex = i;
                    i += currentChar.length;

                    // Обработка заглавных букв — анимация тряски для капса
                    if (this._shouldShakeAt(text, charIndex)) {
                        const span = document.createElement('span');
                        span.textContent = currentChar;
                        if (enableTextShake) {
                            span.classList.add('lcm-shake-text');
                        }
                        messageTextEl.appendChild(span);
                    } else {
                        messageTextEl.appendChild(document.createTextNode(currentChar));
                    }

                    // Звук на каждый символ (если нет озвучки)
                    if (!voiceoverAudio && soundInstance && !silentCharPattern.test(currentChar)) {
                        soundInstance.currentTime = 0;
                        soundInstance.playbackRate = 0.85 + Math.random() * 0.3;
                        soundInstance.volume = voiceVolume;
                        try {
                            await soundInstance.play();
                        } catch (e) {
                            // Игнорируем ошибки автовоспроизведения
                        }
                        // Пока запускался звук, сообщение могли прервать
                        if (token.cancelled) {
                            resolve();
                            return;
                        }
                    }

                    // Задержка: знаки препинания — дольше, остальные — по скорости
                    const baseDelay = punctuationPattern.test(currentChar) ? 350 : 200;
                    setTimeout(typeWriter, Math.max(baseDelay - effectiveTypingSpeed, 10));
                } else {
                    // Сообщение завершено — затухаем только звук набора (не озвучку!)
                    if (soundInstance) {
                        this._fadeOutAudio(soundInstance, 800);
                    }

                    // Показываем картинку если есть
                    const imageEl = container.querySelector('.lcm-message-image');
                    if (imageEl) {
                        imageEl.style.display = 'block';
                    }

                    // Ждём завершения озвучки + 3 секунды паузы перед закрытием рамки
                    const startCollapsing = () => {
                        // Сообщение успели прервать — его контейнер уже удалён, схлопывать нечего
                        if (token.cancelled) return;
                        // Очищаем ссылки только если они всё ещё указывают на это сообщение
                        if (this.currentContainer === container) {
                            this.currentAudio = null;
                            this.currentContainer = null;
                            this._currentToken = null;
                        }
                        container.classList.add('collapsing');
                        setTimeout(() => container.remove(), 3000);
                        resolve();
                    };

                    if (voiceoverAudio && !voiceoverAudio.paused) {
                        // Ждём завершения озвучки, потом пауза 3 сек, потом схлопывание
                        voiceoverAudio.addEventListener('ended', () => setTimeout(startCollapsing, 3000), { once: true });
                    } else {
                        // Если озвучки нет — пауза 3 сек и схлопываем
                        setTimeout(startCollapsing, 3000);
                    }
                }
            };

            typeWriter();
        });
    }

    /**
     * Плавно затухает звук за указанное время
     * @param {HTMLAudioElement} audio
     * @param {number} durationMs - Длительность затухания в миллисекундах
     */
    static _fadeOutAudio(audio, durationMs = 800) {
        if (!audio || audio.paused) return;
        const startVolume = audio.volume;
        const steps = 20;
        const stepTime = durationMs / steps;
        let step = 0;

        const tick = () => {
            step++;
            if (step >= steps || audio.paused) {
                audio.pause();
                audio.currentTime = 0;
                audio.volume = startVolume;
                return;
            }
            audio.volume = Math.max(startVolume * (1 - step / steps), 0);
            setTimeout(tick, stepTime);
        };
        tick();
    }

    /**
     * Ожидает готовности аудио к воспроизведению
     * @param {HTMLAudioElement} audio
     * @param {number} timeoutMs - Таймаут в миллисекундах
     * @returns {Promise<void>}
     */
    static _waitForAudio(audio, timeoutMs = 2000) {
        return new Promise((resolve, reject) => {
            const onReady = () => {
                cleanup();
                resolve();
            };
            const onError = () => {
                cleanup();
                reject(new Error(`Audio failed to load: ${audio.src}`));
            };
            const cleanup = () => {
                audio.removeEventListener('canplaythrough', onReady);
                audio.removeEventListener('error', onError);
                clearTimeout(timer);
            };
            // Таймаут не считается ошибкой: продолжаем, и браузер сам начнёт воспроизведение, когда сможет
            const timer = setTimeout(onReady, timeoutMs);

            audio.addEventListener('canplaythrough', onReady, { once: true });
            audio.addEventListener('error', onError, { once: true });
        });
    }

    // ─── MACROS ────────────────────────────────────────────────────

    /**
     * Запрашивает имя макроса и создаёт его. Позиционные аргументы — как у sendCommunicatorMessage
     * @param {string} characterName - Имя персонажа
     * @param {string} portraitPath - Путь к портрету
     * @param {string} message - Текст сообщения
     * @param {string} soundPath - Путь к звуку набора
     * @param {string} voiceoverPath - Путь к озвучке
     * @param {string} imagePath - Путь к прикреплённому изображению
     * @param {string} style - Стиль сообщения
     * @param {number} fontSize - Размер шрифта
     * @param {string|null} fontFamily - Шрифт
     * @param {number|null} typingSpeed - Скорость печати
     * @param {number|null} messageWidth - Ширина окна
     * @param {boolean|null} postImageToChat - Показывать изображение в чате
     */
    static async createCommunicatorMacro(characterName, portraitPath, message, soundPath, voiceoverPath, imagePath, style, fontSize, fontFamily = null, typingSpeed = null, messageWidth = null, postImageToChat = null) {
        // JSON.stringify корректно экранирует переводы строк, кавычки и обратные слэши
        const asStr = value => JSON.stringify(String(value ?? ''));
        const asNum = (value, fallback = 'null') => {
            const num = Number(value);
            return (value === null || value === '' || !Number.isFinite(num)) ? fallback : num;
        };

        const commandText = `// Lancer Communicator Macro
game.modules.get('${MODULE_ID}').api.sendCommunicatorMessage(
    ${asStr(characterName)},
    ${asStr(portraitPath)},
    ${asStr(message)},
    ${asStr(soundPath)},
    ${asStr(voiceoverPath)},
    ${asStr(imagePath)},
    ${asStr(style)},
    ${asNum(fontSize, 14)},
    ${asStr(fontFamily || '')},
    ${asNum(typingSpeed)},
    ${asNum(messageWidth)},
    null,
    ${postImageToChat ?? null}
);`;

        await this._createMacroWithPrompt({
            titleKey: 'LANCER.Settings.CreateMacroName',
            defaultName: `${characterName} Message`,
            portraitPath,
            commandText,
            notificationKey: 'LANCER.Settings.Notifications.MacroCreated',
            errorLabel: 'Macro creation error'
        });
    }

    /**
     * Создаёт быстрый макрос коммуникатора с запросом сообщения при запуске
     * @param {string} characterName - Имя персонажа
     * @param {string} portraitPath - Путь к портрету
     * @param {string} soundPath - Путь к звуку набора
     * @param {string} voiceoverPath - Путь к озвучке
     * @param {string} imagePath - Путь к прикреплённому изображению
     * @param {string} style - Стиль сообщения
     * @param {number} fontSize - Размер шрифта
     * @param {string|null} fontFamily - Шрифт
     * @param {number|null} typingSpeed - Скорость печати
     * @param {number|null} messageWidth - Ширина окна
     * @param {boolean|null} postImageToChat - Показывать изображение в чате
     */
    static async createQuickCommunicatorMacro(characterName, portraitPath, soundPath, voiceoverPath, imagePath, style, fontSize, fontFamily = null, typingSpeed = null, messageWidth = null, postImageToChat = null) {
        // Тело макроса — настоящая функция (см. lancerQuickMacro), а не строка в строке:
        // без многослойного экранирования его невозможно сломать кавычкой или переводом строки
        const config = {
            characterName,
            portraitPath,
            soundPath,
            voiceoverPath,
            imagePath,
            style,
            fontSize: Number(fontSize) || 14,
            fontFamily: fontFamily || '',
            typingSpeed: typingSpeed ?? null,
            messageWidth: messageWidth ?? null,
            postImageToChat: postImageToChat ?? null,
            styles: this.STYLES
        };
        const commandText = `// Lancer Communicator Quick Macro\n(${lancerQuickMacro.toString().replace(/^ {1,4}/gm, '')})(${JSON.stringify(config)});`;

        await this._createMacroWithPrompt({
            titleKey: 'LANCER.Settings.CreateQuickMacroName',
            defaultName: `${characterName} Quick`,
            portraitPath,
            commandText,
            notificationKey: 'LANCER.Settings.Notifications.QuickMacroCreated',
            errorLabel: 'Quick macro creation error'
        });
    }

    /**
     * Открывает окно ввода имени и создаёт script-макрос с кодом commandText.
     * При пустом или занятом имени окно остаётся открытым, чтобы имя можно было исправить.
     * @param {Object} options
     * @param {string} options.titleKey          - Ключ локализации заголовка окна
     * @param {string} options.defaultName       - Предлагаемое имя макроса
     * @param {string} options.portraitPath      - Иконка макроса
     * @param {string} options.commandText       - Код макроса
     * @param {string} options.notificationKey   - Ключ локализации уведомления об успехе
     * @param {string} options.errorLabel        - Подпись ошибки в консоли
     */
    static async _createMacroWithPrompt({ titleKey, defaultName, portraitPath, commandText, notificationKey, errorLabel }) {
        if (!game.user.can('MACRO_SCRIPT')) {
            ui.notifications.warn(game.i18n.localize('LANCER.Settings.CreateMacroTextPerm'));
            return;
        }

        new Dialog({
            title: game.i18n.localize(titleKey),
            content: `
                <form class="lancer-communicator-dialog">
                    <div class="lcm-form-group">
                        <label>${game.i18n.localize('LANCER.Settings.MacroNameLabel')}</label>
                        <input type="text" id="macro-name-input" value="${this._escapeHtml(defaultName)}" style="width:100%">
                    </div>
                </form>
            `,
            buttons: {
                create: {
                    icon: '',
                    label: game.i18n.localize('LANCER.Settings.Create'),
                    callback: (html) => {
                        const macroName = html[0].querySelector('#macro-name-input').value.trim();
                        if (!macroName) {
                            ui.notifications.warn(game.i18n.localize('LANCER.Settings.CreateMacroTextInt'));
                            return false;
                        }
                        if (this._isMacroNameTaken(macroName)) {
                            ui.notifications.warn(game.i18n.localize('LANCER.Settings.Warnings.MacroAlreadyExists'));
                            return false;
                        }

                        Macro.create({
                            name: macroName,
                            type: 'script',
                            command: commandText,
                            img: portraitPath
                        }).then(() => {
                            ui.notifications.info(game.i18n.format(notificationKey, { name: macroName }));
                        }).catch(error => {
                            ui.notifications.error(game.i18n.format('LANCER.Settings.Notifications.MacroError', { error }));
                            console.error(`Lancer Communicator | ${errorLabel}:`, error);
                        });
                    }
                },
                cancel: {
                    icon: '',
                    label: game.i18n.localize('LANCER.Settings.Cancel')
                }
            },
            default: 'create'
        }, { classes: ['dialog', 'lancer-communicator-dialog'] }).render(true);
    }

    // ─── UTILITIES ─────────────────────────────────────────────────

    /**
     * Проверяет существование файла по URL
     * @param {string} path - URL файла
     * @returns {Promise<boolean>}
     */
    static async _validateFile(path) {
        if (!path) return false;
        try {
            const response = await fetch(path, { method: 'HEAD' });
            return response.ok;
        } catch (error) {
            console.error(`Lancer Communicator | File validation failed for ${path}:`, error);
            return false;
        }
    }

    /**
     * Открывает изображение в отдельном окне.
     * Используется namespaced-класс и объектная форма {src}: глобальный ImagePopout
     * и конструктор от строки объявлены устаревшими с V13
     * @param {string} src - Путь к изображению
     */
    static openImagePopout(src) {
        if (!src) return;
        const ImagePopoutClass = foundry.applications.apps.ImagePopout ?? ImagePopout;
        new ImagePopoutClass({ src }).render(true);
    }

    /**
     * Открывает диалог просмотра и экспорта сохранённых сообщений
     */
    static openSaveMessagesDialog() {
        const isGM = game.user.isGM;
        const allowExport = isGM || (game.settings.get(MODULE_ID, 'allowPlayersExport') ?? false);
        // Право на экспорт даёт и право открыть журнал (см. подсказку настройки)
        const allowAccess = allowExport || isGM || (game.settings.get(MODULE_ID, 'allowPlayersAccess') ?? true);

        if (!allowAccess) {
            ui.notifications.warn(game.i18n.localize('LANCER.Settings.Warnings.NoAccessPermission'));
            return;
        }

        const messages = this.savedMessages;
        const count = messages.length;

        // Build chat bubble messages
        const bubbles = count === 0
            ? `<div class="lcm-chat-empty">
                   <i class="fas fa-satellite-dish lcm-chat-empty-icon"></i>
                   <span>${game.i18n.localize('LANCER.Settings.ChatLog.Empty')}</span>
               </div>`
            : messages.map((m) => {
                const ts = m.timestamp ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--';
                const style = m.style || 'green';
                const name = this._escapeHtml(m.characterName || '?');
                const text = this._escapeHtml(m.message || '');
                const initial = this._escapeHtml((m.characterName || '?').charAt(0).toUpperCase());
                const portrait = m.portraitPath
                    ? `<img src="${this._escapeHtml(m.portraitPath)}" alt="${name}" class="lcm-bubble-avatar" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">`
                    : '';
                const isSelf = m.senderId === game.user.id;
                const selfClass = isSelf ? ' lcm-bubble-row--self' : '';
                const imageContent = m.imagePath
                    ? `<div style="margin-top:${text ? '8px' : '0'};"><img ${POPOUT_ATTR} src="${this._escapeHtml(m.imagePath)}" style="max-width:100%; max-height:300px; object-fit:contain; border-radius:4px; cursor:pointer;" alt="Attached Image"></div>`
                    : '';
                return `
                <div class="lcm-bubble-row${selfClass}">
                    <div class="lcm-bubble-avatar-wrap">
                        ${portrait}
                        <div class="lcm-bubble-initial lcm-bubble-initial--${style}"${portrait ? ' style="display:none"' : ''}>${initial}</div>
                    </div>
                    <div class="lcm-bubble-body">
                        <div class="lcm-bubble-header">
                            <span class="lcm-bubble-name lcm-bubble-name--${style}">${name}</span>
                            <span class="lcm-bubble-ts">${ts}</span>
                        </div>
                        <div class="lcm-bubble lcm-bubble--${style}">
                            ${text ? `<div>${text}</div>` : ''}
                            ${imageContent}
                        </div>
                    </div>
                </div>`;
            }).join('');

        const header = `
            <div class="lcm-chat-header">
                <i class="fas fa-satellite-dish"></i>
                <span>${game.i18n.localize('LANCER.Settings.ChatLog.Title')}</span>
                <span class="lcm-chat-header-count">${count}</span>
            </div>`;

        const content = `
            <div class="lancer-communicator-dialog lcm-save-dialog">
                ${header}
                <div class="lcm-chat-feed" id="lcm-chat-feed">
                    ${bubbles}
                </div>
            </div>`;

        const buttons = {};

        if (allowExport) {
            buttons.exportJson = {
                icon: '<i class="fas fa-file-code"></i>',
                label: game.i18n.localize('LANCER.Settings.ChatLog.ExportJSON'),
                callback: () => this._downloadMessages('json')
            };
            buttons.exportTxt = {
                icon: '<i class="fas fa-file-alt"></i>',
                label: game.i18n.localize('LANCER.Settings.ChatLog.ExportTXT'),
                callback: () => this._downloadMessages('txt')
            };
        }

        if (isGM) {
            buttons.clear = {
                icon: '<i class="fas fa-trash"></i>',
                label: game.i18n.localize('LANCER.Settings.ChatLog.Clear'),
                callback: () => {
                    this.savedMessages = [];
                    ui.notifications.info(game.i18n.localize('LANCER.Settings.ChatLog.Cleared'));
                }
            };
        }

        buttons.close = {
            icon: '<i class="fas fa-times"></i>',
            label: game.i18n.localize('LANCER.Settings.Cancel')
        };

        new Dialog({
            title: game.i18n.localize('LANCER.Settings.ChatLog.Title'),
            content,
            buttons,
            default: 'close',
            render: (html) => {
                // Scroll to bottom on open
                const feed = html[0].querySelector('#lcm-chat-feed');
                if (feed) feed.scrollTop = feed.scrollHeight;
            }
        }, {
            width: 800,
            height: 600,
            classes: ['dialog', 'lcm-custom-dialog']
        }).render(true);
    }

    /**
     * Скачивает сохранённые сообщения как файл
     * @param {'json'|'txt'} format - Формат файла
     */
    static _downloadMessages(format) {
        const messages = this.savedMessages;

        // Verificação de segurança extra
        if (!messages || messages.length === 0) {
            ui.notifications.warn(game.i18n.localize('LANCER.Settings.ChatLog.Empty'));
            return;
        }

        let content, mime, ext;

        if (format === 'json') {
            content = JSON.stringify(messages, null, 2);
            mime = 'application/json';
            ext = 'json';
        } else {
            // Formato TXT com limpeza de HTML e melhor espaçamento
            content = messages.map(m => {
                const ts = m.timestamp ? new Date(m.timestamp).toLocaleString() : '--';
                const charName = m.characterName || game.i18n.localize('LANCER.Unknown') || 'Unknown';

                // Remove tags HTML se a mensagem for texto rico (opcional, mas recomendado para TXT)
                const cleanMessage = m.message ? m.message.replace(/<[^>]+>/g, '') : '';
                const imageNote = m.imagePath ? ` [Image Attached: ${m.imagePath}]` : '';

                return `[${ts}] ${charName}: ${cleanMessage}${imageNote}`;
            }).join('\n\n'); // Dupla quebra de linha para separar melhor cada mensagem

            mime = 'text/plain';
            ext = 'txt';
        }

        const date = new Date().toISOString().slice(0, 10);
        const filename = `communicator-log-${date}.${ext}`;

        // Глобальный saveDataToFile устарел с V13 — используем foundry.utils.saveDataToFile
        const saveFile = foundry.utils.saveDataToFile ?? globalThis.saveDataToFile;
        if (typeof saveFile === 'function') {
            saveFile(content, mime, filename);
        } else {
            // Fallback clássico caso a função nativa falhe/não exista
            const blob = new Blob([content], { type: mime });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
    }
}
