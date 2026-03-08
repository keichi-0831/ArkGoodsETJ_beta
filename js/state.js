/* 全局状态与配置 */

        let lastOrderPlan = null;
        const SAVE_MANIFEST_KEY = 'keichiToolSaves-v1.2';
        const ACTIVE_SLOT_KEY = 'keichiToolActiveSlot-v1.2';
        const DEFAULT_SLOT_NAME = '默认存档';
        const LAST_AUTO_SAVE_TIME_KEY_PREFIX = 'keichiToolLastAutoSave-v1.2_';
        const QR_CODES_KEY = 'keichiToolQrCodes-v1.2';
        let currentSlotName = DEFAULT_SLOT_NAME;
        let dynamicItemCounter = 0;
        let lastAutoSaveTimestamp = null;
        let summaryPaidStatusMap = {};

        let itemTypes = {
            'postcard': {
                id_prefix: 'postcard', key: '皮肤明信片',
                defaults: { name: '皮肤明信片', price: 28, chars: 7, sets: 0 },
                avgPriceId: 'final-postcard-price',
                hasChars: true, hasSets: true, isDynamic: false, isSticker: false, setsLabel: '配数'
            },
            'resume': {
                id_prefix: 'resume', key: '人事部简历',
                defaults: { name: '人事部简历', price: 24, chars: 3, sets: 0 },
                avgPriceId: 'final-resume-price',
                hasChars: true, hasSets: true, isDynamic: false, isSticker: false, setsLabel: '配数'
            },
            'pass1': {
                id_prefix: 'pass1', key: '通行证A',
                defaults: { name: '通行证A', price: 350, chars: 7, sets: 0 },
                avgPriceId: 'final-pass1-price',
                hasChars: true, hasSets: true, setsLabel: '盒数', isDynamic: false, isSticker: false
            },
            'pass2': {
                id_prefix: 'pass2', key: '通行证B',
                defaults: { name: '通行证B', price: 350, chars: 7, sets: 0 },
                avgPriceId: 'final-pass2-price',
                hasChars: true, hasSets: true, setsLabel: '盒数', isDynamic: false, isSticker: false
            },
            'sticker': {
                id_prefix: 'sticker', key: '贴纸',
                defaults: { name: '贴纸', price: 20, chars: 8, sets: 0 },
                avgPriceId: 'final-sticker-pair-price',
                hasChars: true, hasSets: true, setsLabel: '包数', isSticker: true, isDynamic: false
            },
            'single': { id_prefix: 'single', key: '单领', isDynamicTabContent: true, isDynamic: false },
            'bonus': { id_prefix: 'bonus', key: '特典', isDynamicTabContent: true, canSplit: true, isDynamic: false }
        };
        const initialItemTypes = JSON.parse(JSON.stringify(itemTypes));
        const STATIC_TYPE_ORDER = ['postcard', 'resume', 'pass1', 'pass2', 'sticker', 'single', 'bonus'];
        let orderedTypesForTabs = [...STATIC_TYPE_ORDER];
