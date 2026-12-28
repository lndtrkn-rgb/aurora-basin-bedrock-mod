/**
 * Aurora Basin — скрипт поведения (Behavior Pack).
 * Minecraft Bedrock 1.21.80+ / @minecraft/server 1.21.80+
 *
 * Механики:
 *  - авроральная энергия игрока (0..100): ночью и в дождь восстанавливается быстрее;
 *  - резонансный кристалл — авроральная вспышка: скорость, прыгучесть, регенерация
 *    и подсветка союзников в радиусе CONFIG.auraRadius;
 *  - резонансная линза — переключатель аврорального зрения (ночное зрение);
 *  - стабилизатор — расходник: сопротивление, сила и заряд энергии;
 *  - чат-команды с префиксом !aurora.
 */

const api = require('@minecraft/server');
const world = api.world;
const system = api.system;
const ItemStack = api.ItemStack;
const CustomComponentRegistry = api.CustomComponentRegistry;

const DEFAULTS = {
    prefix: '!aurora',
    maxEnergy: 100,
    crystalCost: 25,
    lensCooldownSeconds: 3,
    regenIntervalTicks: 100,
    regenNight: 4,
    regenRain: 3,
    regenDay: 1,
    visionRefreshTicks: 40,
    visionSeconds: 60,
    auraRadius: 8
};

let CONFIG = Object.assign({}, DEFAULTS);
try {
    const raw = require('./aurora_config.json');
    if (raw && typeof raw === 'object') {
        CONFIG = Object.assign({}, DEFAULTS, raw);
    }
} catch (err) {
    /* конфиг не найден — работаем на значениях по умолчанию */
}

const DP_ENERGY = 'aurora:energy';
const DP_VISION = 'aurora:vision';
const DP_LENS_CD = 'aurora:lensCooldown';

const ITEMS = {
    crystal_shard: { id: 'aurora:crystal_shard', title: 'Резонансный кристалл' },
    resonance_lens: { id: 'aurora:resonance_lens', title: 'Резонансная линза' },
    stabilizer: { id: 'aurora:stabilizer', title: 'Стабилизатор' }
};

/* ---------------- вспомогательные функции ---------------- */

function clamp(value, min, max) {
    if (value < min) return min;
    if (value > max) return max;
    return value;
}

function getProp(target, key, fallback) {
    try {
        const value = target.getDynamicProperty(key);
        return value === undefined || value === null ? fallback : value;
    } catch (err) {
        return fallback;
    }
}

function setProp(target, key, value) {
    try {
        target.setDynamicProperty(key, value);
    } catch (err) {
        /* свойство недоступно — молча игнорируем */
    }
}

function distance(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const dz = a.z - b.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function getEnergy(player) {
    return clamp(getProp(player, DP_ENERGY, 0), 0, CONFIG.maxEnergy);
}

function setEnergy(player, value) {
    setProp(player, DP_ENERGY, clamp(Math.round(value), 0, CONFIG.maxEnergy));
}

function sendMessage(player, message) {
    try {
        player.sendMessage(message);
    } catch (err) {
        /* игрок вне мира */
    }
}

function playSound(player, sound, options) {
    try {
        player.playSound(sound, options);
    } catch (err) {
        /* звук не критичен */
    }
}

function showActionBar(player, text) {
    try {
        if (player.onScreenDisplay && player.onScreenDisplay.setActionBar) {
            player.onScreenDisplay.setActionBar(text);
        } else if (player.setActionBar) {
            player.setActionBar(text);
        }
    } catch (err) {
        /* HUD недоступен */
    }
}

function spawnParticle(dimension, id, location) {
    try {
        dimension.spawnParticle(id, { x: location.x, y: location.y, z: location.z });
    } catch (err) {
        /* частицы могут быть недоступны */
    }
}

/* ---------------- динамические свойства ---------------- */

function defineProperties() {
    try {
        world.setDynamicPropertyDefinition({
            [DP_ENERGY]: { type: 'number', default: 0, min: 0, max: CONFIG.maxEnergy },
            [DP_VISION]: { type: 'boolean', default: false },
            [DP_LENS_CD]: { type: 'number', default: 0, min: 0 }
        });
    } catch (err) {
        /* на старых версиях определения задаются иначе */
    }
}

defineProperties();

/* ---------------- поведение предметов ---------------- */

function handleCrystalUse(event) {
    const player = event.source;
    if (!player || !player.isValid) return;

    const energy = getEnergy(player);
    if (energy < CONFIG.crystalCost) {
        sendMessage(player, '§c[Аврора] §fНедостаточно энергии: §e' + Math.floor(energy) + '§f/' + CONFIG.crystalCost + '§f.');
        playSound(player, 'random.negative');
        return;
    }
    setEnergy(player, energy - CONFIG.crystalCost);

    player.addEffect('speed', 30, { amplifier: 1, showParticles: true });
    player.addEffect('jump_boost', 30, { amplifier: 1, showParticles: true });
    player.addEffect('regeneration', 10, { amplifier: 0, showParticles: true });

    const center = player.location;
    spawnParticle(player.dimension, 'minecraft:portal_particle', { x: center.x, y: center.y + 1, z: center.z });
    spawnParticle(player.dimension, 'minecraft:endrod', { x: center.x, y: center.y + 1, z: center.z });

    for (const other of world.getAllPlayers()) {
        if (!other.isValid || other.id === player.id) continue;
        if (distance(center, other.location) > CONFIG.auraRadius) continue;
        other.addEffect('speed', 20, { amplifier: 0, showParticles: false });
        other.addEffect('night_vision', 20, { amplifier: 0, showParticles: false });
        spawnParticle(other.dimension, 'minecraft:endrod', other.location);
    }

    sendMessage(player, '§b[Аврора] §fВспышка! Осталось энергии: §e' + Math.floor(getEnergy(player)) + '§f/' + CONFIG.maxEnergy + '§f.');
    playSound(player, 'random.orb', { volume: 0.6, pitch: 1.5 });
}

function toggleVision(player) {
    const active = getProp(player, DP_VISION, false) === true;
    setProp(player, DP_VISION, !active);
    if (active) {
        try { player.removeEffect('night_vision'); } catch (err) { /* эффекта нет */ }
        sendMessage(player, '§b[Аврора] §fАвроральное зрение §cвыключено§f.');
        playSound(player, 'random.orb', { pitch: 0.8 });
    } else {
        player.addEffect('night_vision', CONFIG.visionSeconds, { amplifier: 0, showParticles: false });
        sendMessage(player, '§b[Аврора] §fАвроральное зрение §aвключено§f.');
        playSound(player, 'random.orb', { pitch: 1.4 });
    }
    return !active;
}

function handleLensUse(event) {
    const player = event.source;
    if (!player || !player.isValid) return;

    const now = world.getAbsoluteTime();
    const readyAt = getProp(player, DP_LENS_CD, 0);
    if (now < readyAt) {
        sendMessage(player, '§c[Аврора] §fЛинза перезаряжается ещё §e' + Math.ceil((readyAt - now) / 20) + '§f с.');
        return;
    }
    setProp(player, DP_LENS_CD, now + CONFIG.lensCooldownSeconds * 20);
    toggleVision(player);
}

function handleStabilizerUse(event) {
    const player = event.source;
    if (!player || !player.isValid) return;

    setEnergy(player, getEnergy(player) + 30);
    player.addEffect('resistance', 60, { amplifier: 1, showParticles: true });
    player.addEffect('strength', 60, { amplifier: 0, showParticles: true });
    sendMessage(player, '§b[Аврора] §fСтабилизатор: сопротивление II, сила I и §e+30§f энергии.');
    playSound(player, 'random.orb', { volume: 0.5, pitch: 1.2 });
}

/* ---------------- регистрация кастомных компонентов ---------------- */

const startupEvent = (system.beforeEvents && system.beforeEvents.startup) ? system.beforeEvents.startup : world.beforeEvents.startup;
startupEvent.subscribe(() => {
    defineProperties();
    if (!CustomComponentRegistry) return;
    const registry = new CustomComponentRegistry();
    registry.registerCustomComponent({ id: 'aurora:crystal', onUse: handleCrystalUse });
    registry.registerCustomComponent({ id: 'aurora:lens', onUse: handleLensUse });
    registry.registerCustomComponent({ id: 'aurora:stabilizer', onUse: handleStabilizerUse });
});

/* ---------------- игровые циклы ---------------- */

system.runInterval(() => {
    const time = world.getTimeOfDay();
    const isNight = time >= 13000 && time < 23000;
    for (const player of world.getAllPlayers()) {
        if (!player.isValid) continue;
        let gain = isNight ? CONFIG.regenNight : CONFIG.regenDay;
        try {
            const weather = player.dimension.getWeather();
            if (weather && weather.rainLevel > 0 && CONFIG.regenRain > gain) gain = CONFIG.regenRain;
        } catch (err) {
            /* погода недоступна */
        }
        if (getEnergy(player) < CONFIG.maxEnergy) {
            setEnergy(player, getEnergy(player) + gain);
        }
    }
}, CONFIG.regenIntervalTicks);

system.runInterval(() => {
    for (const player of world.getAllPlayers()) {
        if (!player.isValid) continue;
        if (getProp(player, DP_VISION, false) === true) {
            player.addEffect('night_vision', CONFIG.visionSeconds, { amplifier: 0, showParticles: false });
        }
    }
}, CONFIG.visionRefreshTicks);

system.runInterval(() => {
    for (const player of world.getAllPlayers()) {
        if (!player.isValid) continue;
        const energy = getEnergy(player);
        if (energy < CONFIG.maxEnergy) {
            showActionBar(player, '§b[Аврора] §fЭнергия: §e' + Math.floor(energy) + '§f/' + CONFIG.maxEnergy);
        }
    }
}, 20);

/* ---------------- чат-команды ---------------- */

function splitArgs(text) {
    const parts = [];
    for (const chunk of text.split(' ')) {
        if (chunk.length > 0) parts.push(chunk);
    }
    return parts;
}

function giveItem(player, key, count) {
    const item = ITEMS[key];
    if (!item) {
        sendMessage(player, '§c[Аврора] §fНеизвестный предмет: §e' + key);
        return;
    }
    try {
        const inventory = player.getComponent('minecraft:inventory').container;
        inventory.addItem(new ItemStack(item.id, count));
        sendMessage(player, '§b[Аврора] §fВыдано: §e' + count + '× §f' + item.title + '§f.');
    } catch (err) {
        sendMessage(player, '§c[Аврора] §fНе удалось выдать предмет.');
    }
}

function handleCommand(player, message) {
    const prefix = CONFIG.prefix;
    if (!message || !message.toLowerCase().startsWith(prefix)) return false;

    const args = splitArgs(message.slice(prefix.length).trim());
    const command = (args.shift() || 'help').toLowerCase();

    switch (command) {
        case 'help':
            sendMessage(player, '§b[Аврора] §fКоманды: §e!aurora help§f, §e!aurora energy§f, §e!aurora energy set <0-100>§f, §e!aurora give <crystal_shard|resonance_lens|stabilizer> [n]§f, §e!aurora vision§f, §e!aurora reset§f');
            break;
        case 'energy': {
            if (args[0] && args[0].toLowerCase() === 'set') {
                const value = Number(args[1]);
                if (!isFinite(value)) {
                    sendMessage(player, '§c[Аврора] §fУкажите число от 0 до ' + CONFIG.maxEnergy + '.');
                    break;
                }
                setEnergy(player, value);
                sendMessage(player, '§b[Аврора] §fЭнергия установлена: §e' + Math.floor(getEnergy(player)) + '§f/' + CONFIG.maxEnergy + '§f.');
                break;
            }
            sendMessage(player, '§b[Аврора] §fЭнергия: §e' + Math.floor(getEnergy(player)) + '§f/' + CONFIG.maxEnergy + '§f.');
            break;
        }
        case 'give': {
            const key = (args[0] || '').toLowerCase();
            let count = Number(args[1]);
            if (!isFinite(count) || count < 1) count = 1;
            if (count > 64) count = 64;
            giveItem(player, key, count);
            break;
        }
        case 'vision':
            toggleVision(player);
            break;
        case 'reset':
            setEnergy(player, 0);
            setProp(player, DP_VISION, false);
            try { player.removeEffect('night_vision'); } catch (err) { /* эффекта нет */ }
            sendMessage(player, '§b[Аврора] §fЭнергия сброшена, авроральное зрение выключено.');
            break;
        default:
            sendMessage(player, '§c[Аврора] §fНеизвестная команда: §e' + command + '§f. Список команд: §e!aurora help§f.');
    }
    return true;
}

try {
    world.beforeEvents.chatSend.subscribe((event) => {
        if (handleCommand(event.sender, event.message)) {
            event.cancel = true;
        }
    });
} catch (err) {
    system.afterEvents.chatSend.subscribe((event) => {
        handleCommand(event.sender, event.message);
    });
}

try {
    world.afterEvents.playerSpawn.subscribe((event) => {
        const player = event.player;
        if (!player) return;
        sendMessage(player, '§b[Аврора] §fБассейн Авроры активен. Помощь: §e!aurora help§f.');
    });
} catch (err) {
    /* событие спавна недоступно */
}
