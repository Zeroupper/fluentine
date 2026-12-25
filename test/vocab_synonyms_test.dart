import 'package:flutter_test/flutter_test.dart';
import 'package:fluentine/course.dart';
import 'package:fluentine/controllers/study_controller.dart';
import 'package:fluentine/data/vocab_repository.dart';
import 'package:fluentine/models/review_state.dart';
import 'package:fluentine/models/vocab_word.dart';
import 'package:fluentine/services/answer_checker.dart';

void main() {
  VocabWord w(int id, String en, List<String> hu) => VocabWord(
        id: id,
        target: en,
        known: hu,
        level: CefrLevel.a1,
        pos: 'adverb',
      );

  // "csak" is the Hungarian for both of these.
  final just = w(1, 'just', ['csak', 'éppen']);
  final only = w(2, 'only', ['csak', 'csupán']);
  final vocab = VocabRepository([just, only, w(3, 'dog', ['kutya'])]);

  test('words sharing a Hungarian meaning are mutual synonyms', () {
    expect(vocab.targetSynonyms(just), containsAll(['just', 'only']));
    expect(vocab.targetSynonyms(only), containsAll(['just', 'only']));
    expect(vocab.targetSynonyms(w(3, 'dog', ['kutya'])), ['dog']);
  });

  test('either English word is correct on a shared Hungarian prompt', () {
    for (final card in [just, only]) {
      final p = StudyPrompt(card, Direction.toTarget,
          targetSynonyms: vocab.targetSynonyms(card));
      expect(p.promptText, 'csak');
      for (final answer in ['just', 'only']) {
        expect(AnswerChecker.check(answer, p.accepted, language: Language.english),
            Grade.correct,
            reason: '"$answer" should be accepted for ${card.target}');
      }
      expect(AnswerChecker.check('dog', p.accepted, language: Language.english),
          Grade.wrong);
    }
  });

  test('a word sharing only a meaning that is not asked is not accepted', () {
    final hot = w(1, 'hot', ['forró', 'meleg']);
    final warm = w(2, 'warm', ['meleg']);
    final vocab = VocabRepository([hot, warm]);
    expect(vocab.targetSynonyms(hot), ['hot']);
    expect(vocab.targetSynonyms(warm), containsAll(['warm', 'hot']));
  });

  test('without the deck index a prompt falls back to its own English', () {
    final p = StudyPrompt(just, Direction.toTarget);
    expect(p.accepted, ['just']);
  });
}
