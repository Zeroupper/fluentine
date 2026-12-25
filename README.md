<img src="android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png" width="96" alt="OpenFluent icon">

# OpenFluent

**An open source, personalized AI language tutor for everyone.**

Fuck the subscriptions. Fuck the learning apps. We're building something
cheaper, faster and better.

## What it does

- **Flashcards** with spaced repetition: words you struggle with come back sooner
- **Grammar lessons** with exercises
- **AI practice**: write sentences and get them corrected, plus reading,
  listening and exams at your level
- **Speaking practice** and dictation

Flashcards and grammar work offline, without an API key.

## Languages

| You speak | You learn | Status |
|---|---|---|
| Hungarian | English (A1–B1) | Ready |
| English | Danish (A1–B1) | Ready, not yet reviewed by a native speaker |

**Want another language? Add it.** A course is a folder of JSON files under
`assets/data/` (vocabulary, speaking sentences and grammar lessons), an entry in
`lib/course.dart` and the menus in `lib/l10n/`. Open an
issue to say which language you want, or send a pull request.

## What it costs

The app is free. The AI features run on your own
[OpenRouter](https://openrouter.ai) API key, so you pay OpenRouter for what you
use. That can get expensive with heavy use or a pricier model. If more people
find the app useful, we'll optimize it further to bring the cost down.

Set the key in the app under Settings. It is kept in the device's encrypted
storage and is never built into the APK.

## Install

Android 7 or newer: download the APK from
[Releases](https://github.com/Zeroupper/openfluent/releases).

## Development

```bash
flutter run
flutter test
flutter analyze
./deploy.sh   # release APK onto the connected phone
```

The scripts in `tool/` read the OpenRouter key from `.env` (gitignored, see
`.env.example`).

The English vocabulary (2000 words) is generated offline from the CEFR-J
wordlist and a Wiktionary `.mobi` dictionary. Common words are hand-verified in
`tool/overrides.json`.

```bash
pip install mobi beautifulsoup4 wordfreq
python tool/build_vocab.py --mobi "path/to/Hungarian-English Wiktionary dictionary.mobi"
```

The Danish course is written by hand in `tool/da/`. Genders and word forms come
from the [Danish Wiktionary extract](https://kaikki.org/dictionary/Danish/).

```bash
uv run --with wordfreq tool/da/build_vocab.py kaikki.org-dictionary-Danish.jsonl
python tool/da/build_lessons.py
```

## License

The code is [MIT](LICENSE). The vocabulary data is CC BY-SA 4.0. The music and
animations are third-party works and are not covered by the MIT license. See
[assets/data/LICENSES.md](assets/data/LICENSES.md).
