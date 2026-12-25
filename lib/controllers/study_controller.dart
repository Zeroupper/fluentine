import 'package:flutter/foundation.dart';

import '../course.dart';
import '../data/srs_repository.dart';
import '../models/review_state.dart';
import '../models/vocab_word.dart';
import '../services/answer_checker.dart';
import '../services/session_builder.dart';
import '../services/srs_scheduler.dart';

enum StudyPhase { prompting, correct, almost, wrong, finished }

typedef LoadState = Future<ReviewState> Function(int wordId, Direction dir);
typedef SaveReview = Future<void> Function(ReviewState updated, int quality);

/// The word + direction currently on screen, with derived prompt/answer text.
class StudyPrompt {
  final VocabWord word;
  final Direction direction;

  /// Every word that means the same thing, so a prompt with several
  /// translations accepts any of them. Defaults to the card's own word when no
  /// deck-wide index is available.
  final List<String>? targetSynonyms;

  const StudyPrompt(this.word, this.direction, {this.targetSynonyms});

  bool get _toKnown => direction == Direction.toKnown;
  Language get answerLanguage =>
      _toKnown ? Course.current.known : Course.current.target;
  String get promptText => _toKnown ? word.target : word.known.first;
  String get answerText => _toKnown ? word.known.join(', ') : word.target;
  List<String> get accepted =>
      _toKnown ? word.known : (targetSynonyms ?? [word.target]);

  /// The side that is spoken: always the language being learnt.
  String get targetText => word.target;

  /// The right answer in [heard], if it is there: the whole of it, or its last
  /// words, as in "um, dog" or "dog dog".
  String? recognize(String heard) {
    final words = heard.trim().split(RegExp(r'\s+'));
    for (var i = 0; i < words.length; i++) {
      final said = words.skip(i).join(' ');
      if (AnswerChecker.check(said, accepted, language: answerLanguage) ==
          Grade.correct) {
        return said;
      }
    }
    return null;
  }
}

/// A card answered wrong in this session, with every wrong answer given.
typedef MissedCard = ({
  SessionCard card,
  StudyPrompt prompt,
  List<String> answers,
});

/// Duolingo-style study loop. Persists exactly one SM-2 review per card per
/// session: the first attempt. Repeats of a failed card are practice only, as
/// a word just read off the screen says nothing about remembering it.
class StudyController extends ChangeNotifier {
  final List<SessionCard> _queue;
  final VocabWord Function(int id) _lookup;
  final List<String> Function(VocabWord)? _synonyms;
  final LoadState _loadState;
  final SaveReview _saveReview;
  final DateTime Function() _clock;
  final bool Function(String)? _isWord;

  /// Another round of words just seen: nothing is graded or saved.
  final bool isPractice;

  // ponytail: callbacks (not a repo interface) keep this DB-free and unit-testable.
  final Set<String> _graded = {};
  final Set<String> _resolved = {};
  final Map<SessionCard, List<String>> _wrongAnswers = {};

  /// Distinct cards; the queue itself grows as failed ones are re-inserted.
  final int totalCards;

  int _index = 0;
  StudyPhase _phase = StudyPhase.prompting;
  String _lastInput = '';
  bool _wasFirstTry = false;

  StudyController({
    required List<SessionCard> queue,
    required VocabWord Function(int id) lookup,
    required LoadState loadState,
    required SaveReview saveReview,
    List<String> Function(VocabWord)? synonyms,
    bool Function(String)? isWord,
    DateTime Function()? clock,
    this.isPractice = false,
  })  : _queue = List.of(queue),
        _lookup = lookup, // ignore: prefer_initializing_formals
        _synonyms = synonyms, // ignore: prefer_initializing_formals
        _isWord = isWord, // ignore: prefer_initializing_formals
        _loadState = loadState, // ignore: prefer_initializing_formals
        _saveReview = saveReview, // ignore: prefer_initializing_formals
        _clock = clock ?? DateTime.now,
        totalCards = queue.toSet().length;

  /// Wires persistence to a real [SrsRepository].
  factory StudyController.withRepo({
    required List<SessionCard> queue,
    required VocabWord Function(int id) lookup,
    required SrsRepository srs,
    List<String> Function(VocabWord)? synonyms,
    bool Function(String)? isWord,
    DateTime Function()? clock,
  }) {
    return StudyController(
      queue: queue,
      lookup: lookup,
      synonyms: synonyms,
      isWord: isWord,
      clock: clock,
      loadState: srs.stateFor,
      saveReview: (updated, quality) =>
          srs.save(updated, quality: quality, reviewedAt: updated.lastReviewedAt),
    );
  }

  StudyPhase get phase => _phase;
  bool get isFinished => _phase == StudyPhase.finished;
  String get lastInput => _lastInput;
  String get cardKey => _queue[_index].key;

  /// Whether the last [check] was the one that counts for this card.
  bool get wasFirstTry => _wasFirstTry;
  List<MissedCard> get missed => [
        for (final MapEntry(key: card, value: answers) in _wrongAnswers.entries)
          (card: card, prompt: _promptFor(card), answers: answers),
      ];

  /// Another round of just the [missed] cards.
  StudyController practiceMissed() => StudyController(
        queue: _wrongAnswers.keys.toList(),
        lookup: _lookup,
        synonyms: _synonyms,
        isWord: _isWord,
        loadState: _loadState,
        saveReview: _saveReview,
        isPractice: true,
      );

  double get progress =>
      totalCards == 0 ? 1 : _resolved.length / totalCards;

  StudyPrompt? get prompt =>
      _index >= _queue.length ? null : _promptFor(_queue[_index]);

  StudyPrompt _promptFor(SessionCard c) {
    final word = _lookup(c.wordId);
    return StudyPrompt(word, c.direction,
        targetSynonyms: _synonyms?.call(word));
  }

  Future<void> check(String input) async {
    if (_phase != StudyPhase.prompting) return;
    final p = prompt;
    if (p == null) return;
    final card = _queue[_index];
    _lastInput = input;
    final grade =
        AnswerChecker.check(input, p.accepted,
            language: p.answerLanguage, isWord: _isWord);
    if (grade == Grade.wrong) {
      (_wrongAnswers[card] ??= []).add(input.trim());
    } else {
      _resolved.add(card.key);
    }
    final (phase, quality) = switch (grade) {
      Grade.correct => (StudyPhase.correct, 5),
      Grade.almost => (StudyPhase.almost, 4),
      Grade.wrong => (StudyPhase.wrong, 1),
    };
    _phase = phase;
    _wasFirstTry = _graded.add(card.key) && !isPractice;
    try {
      if (_wasFirstTry) await _persist(card, quality);
    } catch (_) {
      _graded.remove(card.key); // so its next answer is saved instead
      rethrow;
    } finally {
      notifyListeners(); // a failed save must not freeze the card on screen
    }
  }

  /// Advance after a banner ("Next" for pass, "Got it" for wrong).
  Future<void> proceed() async {
    if (_phase == StudyPhase.wrong) {
      final card = _queue[_index];
      final pos = SessionBuilder.reinsertPosition(_index, _queue.length);
      _queue.insert(pos, card);
    }
    _index++;
    _phase = _index >= _queue.length
        ? StudyPhase.finished
        : StudyPhase.prompting;
    notifyListeners();
  }

  Future<void> _persist(SessionCard card, int quality) async {
    final state = await _loadState(card.wordId, card.direction);
    final updated = SrsScheduler.applyReview(state, quality, _clock());
    await _saveReview(updated, quality);
  }
}
