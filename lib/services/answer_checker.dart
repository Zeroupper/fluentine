import '../course.dart';

/// Grade for a typed answer.
enum Grade { correct, almost, wrong }

/// [word] of the deck without what stands in front of it: "hund" for "en hund",
/// "spise" for "at spise".
String bare(String word) => word.replaceFirst(RegExp(r'^(en|et|at) '), '');

/// Pure answer checking: normalized match against a list of accepted answers,
/// with accent-only mismatches graded as [Grade.almost] (accents are meaningful:
/// kor / kór / kör differ).
class AnswerChecker {
  // Combining marks: acute U+0301, diaeresis U+0308, ring U+030A, double acute
  // U+030B.
  static const _acute = 0x0301;
  static const _diaeresis = 0x0308;
  static const _ring = 0x030A;
  static const _dblAcute = 0x030B;

  /// Compose accented vowels typed as base letter + combining mark
  /// (e.g. 'a' + U+0301) into the precomposed form the asset stores, so an
  /// exact match works regardless of the keyboard's Unicode output.
  static String _composeAccents(String s) {
    const map = {
      'a301': 'á', 'e301': 'é', 'i301': 'í', 'o301': 'ó', 'u301': 'ú',
      'o308': 'ö', 'u308': 'ü', 'o30b': 'ő', 'u30b': 'ű', 'a30a': 'å',
    };
    final runes = s.runes.toList();
    final out = StringBuffer();
    for (var i = 0; i < runes.length; i++) {
      if (i + 1 < runes.length) {
        final mark = runes[i + 1];
        if (const {_acute, _diaeresis, _ring, _dblAcute}.contains(mark)) {
          final key =
              '${String.fromCharCode(runes[i])}${mark.toRadixString(16)}';
          final composed = map[key];
          if (composed != null) {
            out.write(composed);
            i++; // consume the combining mark
            continue;
          }
        }
      }
      out.writeCharCode(runes[i]);
    }
    return out.toString();
  }

  /// Lowercase, compose accents, trim, collapse whitespace, strip terminal
  /// punctuation, and drop what may be left out in front of a word.
  static String normalize(String input, Language language) {
    var s = _composeAccents(input.toLowerCase()).trim();
    s = s.replaceAll(RegExp(r'\s+'), ' ');
    s = s.replaceAll(RegExp(r'[.!?,;:]+$'), '').trim();
    return switch (language) {
      // Case endings are written either way: "-ban" and "ban" are the same.
      Language.hungarian => s.replaceFirst(RegExp(r'^(-|az |a )+'), ''),
      Language.english => s.replaceFirst(RegExp(r'^(to|an?|the) '), ''),
      // Without a Danish keyboard, the three letters are written like this.
      Language.danish => s
          .replaceFirst(RegExp(r'^at '), '')
          .replaceAll('ae', 'æ')
          .replaceAll('oe', 'ø')
          .replaceAll('aa', 'å'),
    }
        .trim();
  }

  static const _accentMap = {
    'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ö': 'o',
    'ő': 'o', 'ú': 'u', 'ü': 'u', 'ű': 'u',
    'æ': 'a', 'ø': 'o', 'å': 'a',
  };

  static String _fold(String s) {
    final b = StringBuffer();
    for (final ch in s.split('')) {
      b.write(_accentMap[ch] ?? ch);
    }
    // Also drop any leftover combining diacritics (U+0300–U+036F).
    return b.toString().replaceAll(RegExp('[̀-ͯ]'), '');
  }

  /// [accepted] are the correct answers in [language]. A single slip
  /// of the finger is only "almost", unless [isWord] says it is another word.
  static Grade check(String input, List<String> accepted,
      {required Language language, bool Function(String)? isWord}) {
    var normInput = normalize(input, language);
    if (normInput.isEmpty) return Grade.wrong;
    var normAccepted = [for (final a in accepted) normalize(a, language)];
    if (normAccepted.contains(normInput)) return Grade.correct;
    if (language == Language.danish) {
      // "hund" will do for "en hund", but "et hund" is a slip.
      final typed = normInput;
      normInput = bare(typed);
      normAccepted = normAccepted.map(bare).toList();
      if (normAccepted.contains(normInput)) {
        return typed == normInput ? Grade.correct : Grade.almost;
      }
    }
    // Accept either Hungarian verb form: infinitive (látni) or 3rd person (lát).
    if (language == Language.hungarian) {
      final stemInput = _verbStem(normInput);
      if (normAccepted.any((a) => _verbStem(a) == stemInput)) {
        return Grade.correct;
      }
      // Accept any vowel-harmony variant of a case ending: -ban/-ben are one
      // suffix, and which one is correct depends on a word that is not here.
      // Only for answers the deck writes with a leading hyphen — plain words
      // must keep their accents, since kor / kór / kör are three words.
      final group = _harmonyGroup(normInput);
      if (group != null) {
        for (var i = 0; i < accepted.length; i++) {
          if (!accepted[i].trimLeft().startsWith('-')) continue;
          if (_harmonyGroup(normAccepted[i]) == group) return Grade.correct;
        }
      }
    }
    final foldInput = _fold(normInput);
    if (normAccepted.any((a) => _fold(a) == foldInput)) return Grade.almost;
    if (isWord != null &&
        !isWord(normInput) &&
        normAccepted.any((a) => a.length >= 5 && _oneSlip(foldInput, _fold(a)))) {
      return Grade.almost;
    }
    return Grade.wrong;
  }

  /// Whether one letter added, missed, changed or swapped with its neighbour
  /// turns [a] into [b].
  static bool _oneSlip(String a, String b) {
    if ((a.length - b.length).abs() > 1) return false;
    var i = 0;
    while (i < a.length && i < b.length && a[i] == b[i]) {
      i++;
    }
    String from(String s, int at) => at >= s.length ? '' : s.substring(at);
    if (a.length != b.length) {
      return a.length > b.length
          ? from(a, i + 1) == from(b, i)
          : from(a, i) == from(b, i + 1);
    }
    return from(a, i + 1) == from(b, i + 1) ||
        (i + 1 < a.length &&
            a[i] == b[i + 1] &&
            a[i + 1] == b[i] &&
            from(a, i + 2) == from(b, i + 2));
  }

  /// Hungarian case endings, grouped by vowel harmony. Every form in a group is
  /// the same suffix; only the host word decides which one is used, and a
  /// flashcard shows the suffix on its own — so all of them are correct.
  /// Listed accent-folded, so -ból/-ből collapse to one entry and only the
  /// genuine a/e harmony split needs spelling out.
  static const _harmonyGroups = <List<String>>[
    ['ban', 'ben'], // in
    ['ba', 'be'], // into
    ['bol'], // out of  (-ból/-ből)
    ['on', 'en', 'n'], // on  (-on/-en/-ön)
    ['ra', 're'], // onto
    ['rol'], // about, off  (-ról/-ről)
    ['nal', 'nel'], // at
    ['hoz', 'hez'], // to  (-hoz/-hez/-höz)
    ['tol'], // from  (-tól/-től)
    ['val', 'vel'], // with
    ['nak', 'nek'], // for, to
    ['ert'], // for
    ['ig'], // until
    ['kent'], // as
    ['kor'], // at (a time)
  ];

  static final Map<String, int> _harmonyIndex = {
    for (var i = 0; i < _harmonyGroups.length; i++)
      for (final form in _harmonyGroups[i]) form: i,
  };

  static int? _harmonyGroup(String s) => _harmonyIndex[_fold(s)];

  /// Reduces a Hungarian verb form to its stem so the infinitive (-ni) and the
  /// 3rd-person (-ik) forms compare equal: látni/lát, dolgozni/dolgozik.
  // ponytail: heuristic suffix strip, not a full morphology engine; good enough
  // for accepting both dictionary forms of a verb.
  static String _verbStem(String s) {
    if (s.length > 3 && s.endsWith('ni')) return s.substring(0, s.length - 2);
    if (s.length > 3 && s.endsWith('ik')) return s.substring(0, s.length - 2);
    return s;
  }
}
