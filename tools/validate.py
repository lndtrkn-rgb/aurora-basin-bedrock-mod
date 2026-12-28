#!/usr/bin/env python3
"""Проверяет целостность паков: JSON, манифесты, ссылки на текстуры.

Запуск:  python3 tools/validate.py
Код вывода 0 — всё в порядке."""

import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
BP = ROOT / 'behavior_packs' / 'aurora_bp'
RP = ROOT / 'resource_packs' / 'aurora_rp'

errors = []
warnings = []


def load(path: pathlib.Path):
    try:
        with open(path, encoding='utf-8') as handle:
            return json.load(handle)
    except Exception as exc:
        errors.append(str(path.relative_to(ROOT)) + ': невалидный JSON (' + str(exc) + ')')
        return None


def check_manifest(folder: pathlib.Path) -> None:
    manifest = folder / 'manifest.json'
    data = load(manifest)
    if not data:
        return
    header = data.get('header', {})
    if not header.get('uuid'):
        errors.append(str(manifest.relative_to(ROOT)) + ': нет uuid в header')
    if not header.get('version'):
        errors.append(str(manifest.relative_to(ROOT)) + ': нет version в header')
    for module in data.get('modules', []):
        if module.get('type') == 'script':
            entry = module.get('entry', '')
            if not (folder / entry).exists():
                errors.append('скрипт не найден: ' + entry)


def main() -> int:
    check_manifest(BP)
    check_manifest(RP)

    atlas = load(RP / 'textures' / 'item_texture.json')
    known = set()
    if atlas:
        known = set(atlas.get('texture_data', {}).keys())

    identifiers = set()
    for item_file in sorted((BP / 'items').glob('*.json')):
        data = load(item_file)
        if not data:
            continue
        item = data.get('minecraft:item', {})
        identifier = item.get('description', {}).get('identifier', '')
        if not identifier:
            errors.append(str(item_file.relative_to(ROOT)) + ': нет identifier')
        if identifier in identifiers:
            errors.append(str(item_file.relative_to(ROOT)) + ': дубль identifier ' + identifier)
        identifiers.add(identifier)
        components = item.get('components', {})
        icon = components.get('minecraft:icon', {}).get('textures', {}).get('default', '')
        if icon and known and icon not in known:
            errors.append(str(item_file.relative_to(ROOT)) + ': текстура ' + icon + ' отсутствует в item_texture.json')
        if not components.get('minecraft:custom_components'):
            warnings.append(str(item_file.relative_to(ROOT)) + ': нет custom_components')

    for recipe_file in sorted((BP / 'recipes').glob('*.json')):
        data = load(recipe_file)
        if not data:
            continue
        for key, recipe in data.items():
            if not key.startswith('minecraft:recipe_'):
                continue
            result = recipe.get('result', {}).get('item', '')
            if result and result.startswith('aurora:') and result not in identifiers:
                errors.append(str(recipe_file.relative_to(ROOT)) + ': рецепт сьћлает неизвестный предмет ' + result)

    for pack in (BP, RP):
        for source in pack.rglob('*.png.b64'):
            if not source.with_suffix('').exists():
                warnings.append(str(source.relative_to(ROOT)) + ': PNG не восстановлен, запустите tools/restore_textures.py')

    for message in warnings:
        print('WARN  ' + message)
    for message in errors:
        print('ERROR ' + message)
    if errors:
        return 1
    print('OK: пакеты валидны, предметов: ' + str(len(identifiers)))
    return 0


if __name__ == '__main__':
    sys.exit(main())
