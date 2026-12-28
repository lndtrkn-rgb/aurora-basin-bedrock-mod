#!/usr/bin/env python3
"""Восстанавливает PNG-файлы из текстовых исходников *.png.b64.

Зачем так: git и текстовые API надёжно хранят только текст, поэтому исходные
текстуры лежат рядом в base64. Скрипт превращает их в обычные .png, которые
Minecraft понимает.

Запуск:  python3 tools/restore_textures.py
"""

import base64
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


def restore(root: pathlib.Path) -> int:
    restored = 0
    for source in sorted(root.rglob('*.png.b64')):
        target = source.with_suffix('')
        try:
            payload = base64.b64decode(source.read_text(encoding='utf-8').strip())
        except Exception as exc:
            print('ОШИБКА %s: %s' % (source.relative_to(root), exc))
            continue
        target.write_bytes(payload)
        print('OK %s (%d байт)' % (target.relative_to(root), len(payload)))
        restored += 1
    return restored


def main() -> int:
    count = restore(ROOT)
    if count == 0:
        print('Не найдено ни одного *.png.b64 — текстуры уже восстановлены?')
        return 0
    print('Восстановлено файлов: %d' % count)
    return 0


if __name__ == '__main__':
    sys.exit(main())
