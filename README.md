# learn_app — Angol tanulás magyaroknak

Personal Hungarian→English learning app (CEFR A1–B1): spaced-repetition
flashcards, offline grammar lessons, and AI sentence practice + reading.

## Run

```bash
flutter run
./deploy.sh   # release APK onto the connected phone
```

Set the OpenRouter API key in the app under Settings; it is kept in the device's
encrypted storage and never built into the APK. Without a key the app still
works fully offline (flashcards + grammar); only the AI tab is disabled.

The scripts in `tool/` read the key from `.env` (gitignored, see `.env.example`).

## Tests

```bash
flutter test
flutter analyze
```

## Rebuilding the vocabulary

`assets/data/vocabulary.json` (2000 words) is generated offline from the CEFR-J
wordlist + a Wiktionary `.mobi` dictionary. See `assets/data/LICENSES.md`:

```bash
pip install mobi beautifulsoup4 wordfreq
python tool/build_vocab.py --mobi "path/to/Hungarian-English Wiktionary dictionary.mobi"
```

Common words are hand-verified in `tool/overrides.json`.
