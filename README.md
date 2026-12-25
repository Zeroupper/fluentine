<img src="mobile/assets/icon.png" width="96" alt="Fluentine icon">

# Fluentine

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

**Want another language? Add it.** It is content, not code:

1. `mobile/src/languages/`: how the language is written, checked and spoken.
   Skip it if the language is already there.
2. `mobile/src/courses/<language>/`: vocabulary, speaking sentences and grammar
   lessons as JSON. Copy the shape of `english/`.
3. An entry in `mobile/src/courses/index.ts`.

`npm test` checks the content of every course. Open an issue to say which
language you want, or send a pull request.

## What it costs

The app is free. The AI features run on your own
[OpenRouter](https://openrouter.ai) API key, so you pay OpenRouter for what you
use. That can get expensive with heavy use or a pricier model. If more people
find the app useful, we'll optimize it further to bring the cost down.

Set the key in the app under Settings. It is kept in the device's encrypted
storage and is never built into the APK.

## Install

Android 7 or newer: download the APK from
[Releases](https://github.com/Zeroupper/fluentine/releases).

## Development

The app is in `mobile/`: Expo, React Native and TypeScript.

```bash
cd mobile
npm install
npm run android     # on a phone or an emulator
npm test
npm run typecheck
npm run release -- -m "What changed"   # live update to every phone
../deploy.sh        # signed release APK onto the connected phone
```

A live update carries code, content and assets. It reaches only APKs with the
same native side, so a new native package, permission or Expo SDK needs a new
APK from `deploy.sh`.

| Folder in `mobile/src/` | What is in it |
|---|---|
| `languages/`, `courses/` | Everything specific to a language |
| `core/` | The learning rules: plain functions, no React |
| `data/` | What is stored on the device |
| `ai/` | Prompts and the OpenRouter client |
| `state/` | What the screens share |
| `device/` | Speech, microphone, reminders, files |
| `ui/`, `components/` | Building blocks of the screens |
| `app/` | The screens: one file per route |

The first version, in Flutter, is still in `lib/` until the new one has proven
itself.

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

The code is [MIT](LICENSE). The vocabulary data is CC BY-SA 4.0. The sounds and
animations are third-party works and are not covered by the MIT license. See
[LICENSES.md](mobile/src/courses/LICENSES.md).
