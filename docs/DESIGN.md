# Дизайн-заметки

## Замысел

Мод добавляет в игру новую величину — энергию. Она хранится у игрока и тратится на особые предметы.

## Файлы

```
behavior_packs/aurora_bp
├── manifest.json        модуль data и модуль script
├── items/                описание трёх предметов
├── recipes/              рецепты крафта
└── scripts/
    ├── main.js            вся логика мода
    └── aurora_config.json параметры баланса

resource_packs/aurora_rp
├── manifest.json
├── textures/item_texture.json  атлас текстур
├── textures/items/*.png        текстуры 16x16
└── texts/                      ru_RU и en_US
```

## Энергия

- Свойство игрока `aurora:energy`, тип number, диапазон 0…100.
- Рост энергии: цикл `system.runInterval` раз в 5 секунд, день +1, ночь +4, дождь +3.
- Погода берётся из `Dimension.getWeather`.

## Кастомные компоненты

Каждый предмет имеет свой компонент в JSON и свой обработчик в скрипте.

| Компонент | Предмет | Что делает |
| --- | --- | --- |
| `aurora:crystal` | `aurora:crystal_shard` | Снимает 25 энергии, даёт скорость и прыгучесть, подсвечивает игроков рядом |
| `aurora:lens` | `aurora:resonance_lens` | Включает и выключает ночное зрение, кулдаун 3 секунды |
| `aurora:stabilizer` | `aurora:stabilizer` | Даёт сопротивление, силу и 30 энергии |

Регистрация идёт в событии `system.beforeEvents.startup` через `CustomComponentRegistry`.

## Команды

Сообщения перехватываются событием `world.beforeEvents.chatSend`, и текст команды отменяется. Если это событие недоступно, используется `system.afterEvents.chatSend`.

## Устойчивость

- Скрипт написан на CommonJS и лежит в одном файле.
- Все вызовы API обёрнуты в `try/catch`, поэтому старые версии игры не ломают мод.
- Если нет `CustomComponentRegistry`, энергия и команды всё равно работают.

## Как расширить

1. Поменять числа в `aurora_config.json`.
2. Добавить файл в `items/`, ячейку в `textures/item_texture.json` и PNG в `textures/items/`.
3. Написать обработчик в `main.js` и зарегистрировать его в `CustomComponentRegistry`.
4. Проверить `python3 tools/validate.py` и `python3 tools/build_mcpack.py`.

## Что можно добавить

- Блок «Авроральный бассейн», который светится ночью.
- Три уровня кристалла с разными эффектами.
- Свет и звук вокруг бассейна в ночное время.
