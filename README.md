# Aurora Basin

Мод (аддон) для **Minecraft Bedrock Edition**, написанный с нуля: behavior pack, resource pack и скрипты на Script API с кастомными компонентами.

**Идея.** В мире появляется авроральная энергия. Игрок копит её (ночью и в дождь — быстрее) и тратит на резонансные предметы, выкованные из кристаллов.

## Возможности

| Предмет | Идентификатор | Что делает |
| --- | --- | --- |
| Резонансный кристалл | `aurora:crystal_shard` | «Авроральная вспышка»: скорость II, прыгучесть II, регенерация, подсветка союзников в радиусе 8 блоков. Стоит 25 энергии. |
| Резонансная линза | `aurora:resonance_lens` | Включает/выключает авроральное зрение (постоянное ночное зрение). Кулдаун 3 секунды. |
| Стабилизатор | `aurora:stabilizer` | Сопротивление II, сила I и +30 энергии. |

### Система энергии

- Значение хранится в динамическом свойстве игрока `aurora:energy` (диапазон 0…100).
- Регенерация каждые 5 секунд: день +1, ночь +4, дождь +3.
- Пока энергия не максимальна, в action bar выводится шкала.

### Чат-команды (префикс `!aurora`)

- `!aurora help` — список команд;
- `!aurora energy` — текущая энергия;
- `!aurora energy set <0-100>` — задать энергию;
- `!aurora give <crystal_shard|resonance_lens|stabilizer> [n]` — выдать предмет;
- `!aurora vision` — переключить авроральное зрение;
- `!aurora reset` — сброс энергии и зрения.

## Требования

- Minecraft Bedrock **1.21.80+** (нужны кастомные компоненты `minecraft:custom_components` в Script API);
- включённый Creator Content — для установки глобальных ресурсов.

## Установка

1. Соберите `.mcaddon` (раздел «Сборка») или возьмите па састема `behavior_packs/aurora_bp` и `resource_packs/aurora_rp`.
2. Windows: скопируйте обе папки в
   `%APPDATA%\..\Local\Packages\Microsoft.MinecraftUWP_8wekyb3d8bbwe\LocalState\games\com.mojang.mcpack`
   Android / iOS: импортируйте `.mcaddon` через «Добавить в Minecraft».
3. В игре: Настройки → Глобальные ресурсы (и Поведение) → включите оба пака.
4. Проверка: в чате наберите `!aurora help`.

## Структура

```
aurora-basin-bedrock-mod/
├── behavior_packs/aurora_bp/
│   ├── manifest.json
│   ├── pack_icon.png.b64
│   ├── items/                 # определение трёх предметов
│   ├── recipes/               # рецепты крафта
│   └── scripts/
│       ├── main.js            # вся логика мода
│       └── aurora_config.json # баланс
├── resource_packs/aurora_rp/
│   ├── manifest.json
│   ├── textures/              # atlas и текстуры предметов
│   └── texts/                 # ru_RU и en_US
├── tools/                       # restore_textures.py, build_mcpack.py, validate.py
└── .github/workflows/           # CI: сборка и релиз
```

## Сборка

```bash
python3 tools/restore_textures.py   # *.png.b64 -> *.png
python3 tools/validate.py            # проверка JSON, манифестов и ссылок на текстуры
python3 tools/build_mcpack.py        # dist/*.mcpack и dist/aurora_basin.mcaddon
```

Полученный `dist/aurora_basin.mcaddon` импортируется в игру двойным кликом.

### Почему текстуры хранятся как base64

Git и текстовые API не переносят бинарные вложения без потерь, поэтому PNG лежат рядом в виде `*.png.b64`. Скрипт `tools/restore_textures.py` (и CI) превращаут их в обычные `.png`, которые читает Minecraft.

## CI

`.github/workflows/build.yml` на каждый пуш: восстанавливает текстуры, ваталидирует паки, собирает `.mcaddon`, коммитит готовые PNG и выкладывает сборку артифактом. Тег `v*` дополнительно публикует релиз с `.mcaddon`.

## Баланс

Всё в `behavior_packs/aurora_bp/scripts/aurora_config.json`: стоимость кристалла, скорость регенерации, радиус ауры, кулдаун линзы, префикс команд.

Больше детали и проектироване ветке из документа описаны в [docs/DESIGN.md](docs/DESIGN.md).

## Лицензия

MIT — см. [LICENSE](LICENSE).
