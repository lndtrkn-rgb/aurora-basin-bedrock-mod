#!/usr/bin/env python3
"""Собирает .mcpack и .mcaddon из паков репозитория.

Запуск:  python3 tools/build_mcpack.py
Результат:
  dist/aurora_basin_bp.mcpack
  dist/aurora_basin_rp.mcpack
  dist/aurora_basin.mcaddon
"""

import pathlib
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / 'dist'

PACKS = {
    'aurora_basin_bp': ROOT / 'behavior_packs' / 'aurora_bp',
    'aurora_basin_rp': ROOT / 'resource_packs' / 'aurora_rp',
}


def zip_pack(folder: pathlib.Path, target: pathlib.Path) -> None:
    """Внутри .mcpack манифест лежит в корне архива."""
    with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED) as archive:
        for path in sorted(folder.rglob('*')):
            if path.is_dir() or path.suffix == '.b64':
                continue
            archive.write(path, path.relative_to(folder).as_posix())


def main() -> None:
    DIST.mkdir(exist_ok=True)
    built = []
    for name, folder in PACKS.items():
        if not folder.is_dir():
            raise SystemExit('Не найден пак: ' + str(folder))
        target = DIST / (name + '.mcpack')
        zip_pack(folder, target)
        built.append(target)
        print('Собран ' + target.name + ' (' + str(target.stat().st_size) + ' байт)')

    addon = DIST / 'aurora_basin.mcaddon'
    with zipfile.ZipFile(addon, 'w', zipfile.ZIP_DEFLATED) as archive:
        for pack in built:
            archive.write(pack, pack.name)
    print('Собран ' + addon.name + ' (' + str(addon.stat().st_size) + ' байт)')


if __name__ == '__main__':
    main()
