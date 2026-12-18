# data

Факты об игре в YAML по модели из `docs/research/04-data-model.md`. Здесь правится содержание мануала: сам мануал в
`docs/manual/` собирается скриптом и руками не редактируется.

После любой правки: `python scripts/validate_data.py`, затем `python scripts/build_manual.py`. Бандл приложения
собирает `python scripts/build_bundle.py`. Файл `released_ids.yaml` хранит id миссий, коллекций и точек из
выпущенных бандлов: его дописывает `python scripts/record_release.py` при выпуске, а замены переименованных id
пишутся в тот же файл руками.

Данные и мануал выходят под CC BY 4.0, условия и исключения (названия из игры, ориентиры gtadb.org) в
`LICENSE-DATA` в корне. Код под MIT, файл `LICENSE`.
