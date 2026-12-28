# Aurora Basin

Мод для **Minecraft Bedrock Edition**. Behavior pack, resource pack и скрипты на Script API.

Идея: в мире появляется авроральная энергия. Игрок копит её и тратит на резонансные предметы.

## Предметы

| Предмет | Идентификатор | Эффект |
| --- | --- | --- |
| Резонансный кристалл | `aurora:crystal_shard` | Вспышка: скорость, прыгучесть, регенерация и подсветка игроков рядом. Стоит 25 энергии. |
| Резонансная линза | `aurora:resonance_lens` | Включает ночное зрение. Кулдаун 3 секунды. |
| Стабилизатор | `aurora:stabilizer` | Сопротивление, сила и 30 энергии. |

## Энергия

- Хранится в свойстве игрока `aurora:energy`, от 0 до 100.
- Каждые 5 секунд энергия растёт: день +1, ночь +4, дождь +3.
- Пока энергия не полная, в action bar видно текущее значение.

## Команды чата

Префикс `!aurora`.

- `!aurora help` — список команд.
- `!aurora energy` — сколько энергии.
- `!aurora energy set <0-100>` — задать энергию.
- `!aurora give <crystal_shard|resonance_lens|stabilizer> [n]` — выдать предмет.
- `!aurora vision` — включить или выключить ночное зрение.
- `!aurora reset` — сбросить энергию и зрение.

## Требования

- Minecraft Bedrock 1.21.80 или новее. Нужны кастомные компоненты в Script API.
- Включённый Creator Content для глобальных ресурсов.

## Установка

1. Соберите `.mcaddon` или скопируйте папки `behavior_packs/aurora_bp` и `resource_packs/aurora_rp`.
2. Windows: папка `%APPDATA%\..\Local\Packages\Microsoft.MinecraftUWP_8wekyb3d8bbwe\LocalState\games\com.mojang.mcpack`
3. Android и iOS: импорт `.mcaddon` через «Добавить в Minecraft».
4. В игре включите оба пака в настройках ресурсов.
5. Проверка: наберите в чат `!aurora help`.

## Структура

```
aurora-basin-bedrock-mod/
├── behavior_packs/aurora_bp/
│   ├── manifest.json
│   ├── pack_icon.png.b64
│   ├── items/                 описание трёх предметов
│   ├── recipes/               рецепты крафта
│   └── scripts/
│       ├── main.js            вся логика мода
│       └── aurora_config.json параметры баланса
├── resource_packs/aurora_rp/
│   ├── manifest.json
│   ├── textures/              атлас и текстуры предметов
│   └── texts/                 локализация ru_RU и en_US
├── tools/                     restore_textures.py, validate.py, build_mcpack.py
└── ci/                        готовый workflow для CI
```

## Сборка

```bash
python3 tools/restore_textures.py
python3 tools/validate.py
python3 tools/build_mcpack.py
```

- `restore_textures.py` — превращает `*.png.b64` в `*.png`.
- `validate.py` — проверяет JSON, манифесты и ссылки на текстуры.
- `build_mcpack.py` — собирает `dist/aurora_basin_bp.mcpack`, `dist/aurora_basin_rp.mcpack` и `dist/aurora_basin.mcaddon`.

Готовый `.mcaddon` ставится в игру двойным кликом.

### Текстуры в base64

Git и текстовые API не передают бинарные файлы без потерь. Поэтому PNG лежат рядом как `*.png.b64`, а скрипт выше превращает их в обычные PNG.

## CI

В папке `ci` лежит готовый workflow. Скопируйте `ci/github-actions.yml` в `.github/workflows/build.yml`: он восстанавливает текстуры, проверяет паки, собирает `.mcaddon` и публикует сборку по тегу `v*`.

## Баланс

Параметры лежат в `behavior_packs/aurora_bp/scripts/aurora_config.json`: цена кристалла, скорость восстановления энергии, радиус вспышки, кулдаун линзы, префикс команд.

Подробности — в [docs/DESIGN.md](docs/DESIGN.md).

## Лицензия

MIT, файл [LICENSE](LICENSE).
