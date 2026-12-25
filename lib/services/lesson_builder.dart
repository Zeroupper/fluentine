import 'package:flutter/material.dart';

import '../controllers/study_controller.dart';
import '../data/grammar_repository.dart';
import '../data/vocab_repository.dart';
import '../l10n/tr.dart';
import '../models/answer.dart';
import '../models/grammar_lesson.dart';
import '../models/review_state.dart';
import '../models/task.dart';
import 'weak_spots.dart';

/// One subject of a personal lesson: why it is there, the rule if it has one,
/// and the practice.
class LessonPart {
  final IconData icon;
  final String title;
  final String about;

  /// The learner's own mistakes this part is made from, with the reason each
  /// one was picked.
  final List<({Answer miss, String reason})> points;
  final List<GrammarSection> rules;

  /// Empty when the AI still has to write them, from [points].
  final List<Task> tasks;

  const LessonPart({
    required this.icon,
    required this.title,
    required this.about,
    required this.points,
    this.rules = const [],
    this.tasks = const [],
  });
}

const _maxWords = 6;
const _maxGrammar = 2;
const _maxSentences = 4;
const _maxOwnSentences = 12;

/// The lesson for the most persistent of [spots]. [ownSentences] are mistakes
/// for the AI to find the pattern in; pass none without an API key.
Future<List<LessonPart>> buildLesson({
  required List<WeakSpot> spots,
  required List<Answer> ownSentences,
  required VocabRepository vocab,
  required GrammarRepository grammar,
}) async {
  List<WeakSpot> top(String prefix, int max) =>
      spots.where((s) => s.topic.startsWith(prefix)).take(max).toList();
  List<({Answer miss, String reason})> points(List<WeakSpot> spots) =>
      [for (final s in spots) (miss: s.misses.first, reason: s.reason)];

  final parts = <LessonPart>[];

  final words = top(wordTopicPrefix, _maxWords);
  final wordTasks = words.map((s) => _wordTask(s, vocab)).nonNulls.toList();
  if (wordTasks.isNotEmpty) {
    final slipped = words.where((s) => s.slipped).length;
    parts.add(LessonPart(
      icon: Skill.words.icon,
      title: wordTasks.length == 1 ? tr('1 word') : tr('{0} words', [wordTasks.length]),
      about: slipped == 0
          ? tr('These words keep going wrong. Look at them once, then try from '
              'memory.')
          : slipped == words.length
              ? tr('You already knew these. Look at them once, then try from '
                  'memory.')
              : tr(
                  'You already knew {0} of these. Look at them once, then try '
                  'from memory.',
                  [slipped]),
      points: points(words),
      tasks: wordTasks,
    ));
  }

  final topics = top(grammarTopicPrefix, _maxGrammar);
  if (topics.isNotEmpty) {
    final index = {for (final m in await grammar.loadIndex()) m.id: m};
    for (final spot in topics) {
      final meta = index[spot.topic.substring(grammarTopicPrefix.length)];
      if (meta == null) continue;
      final lesson = await grammar.loadLesson(meta.file);
      parts.add(LessonPart(
        icon: Skill.grammar.icon,
        title: lesson.title,
        about: 
            tr('{0} Read the rule again, then practise it.', [spot.reason]),
        points: [
          for (final m in spot.misses.take(3)) (miss: m, reason: m.note),
        ],
        rules: lesson.sections,
        tasks: grammarTasks(lesson,
            failed: {for (final m in spot.misses) m.item}, count: 6),
      ));
    }
  }

  final sentences = top(sentenceTopicPrefix, _maxSentences);
  if (sentences.isNotEmpty) {
    parts.add(LessonPart(
      icon: Skill.speaking.icon,
      title: sentences.length == 1
          ? tr('1 sentence')
          : tr('{0} sentences', [sentences.length]),
      about: tr('These did not come out right when you said or built them.'),
      points: points(sentences),
      tasks: [
        for (final s in sentences)
          BuildTask(
            sentence: s.misses.first.correct,
            meaning: s.misses.first.skill == Skill.rolePlay
                ? s.misses.first.question
                : '',
          ),
      ],
    ));
  }

  if (ownSentences.isNotEmpty) {
    parts.add(LessonPart(
      icon: Skill.writing.icon,
      title: tr('Your own sentences'),
      about: tr('The AI looks for what your mistakes in writing and exams have in '
          'common, and makes practice for it.'),
      points: [
        for (final a in ownSentences.reversed.take(_maxOwnSentences))
          (miss: a, reason: a.note),
      ],
    ));
  }
  return parts;
}

WordTask? _wordTask(WeakSpot spot, VocabRepository vocab) {
  final [id, dir] = spot.topic.substring(wordTopicPrefix.length).split(':');
  final word = vocab.byId(int.parse(id));
  if (word == null) return null;
  return WordTask(
    StudyPrompt(word, Direction.fromCode(dir),
        targetSynonyms: vocab.targetSynonyms(word)),
    topic: spot.topic,
  );
}

/// [count] questions of [lesson]: the [failed] ones first, then new ones, and
/// those already [known] only when nothing else is left.
List<ChoiceTask> grammarTasks(
  GrammarLesson lesson, {
  required Set<String> failed,
  Set<String> known = const {},
  required int count,
}) {
  int rank(int i) => failed.contains('$i')
      ? 0
      : known.contains('$i')
          ? 2
          : 1;
  final order = List.generate(lesson.exercises.length, (i) => i)
    ..shuffle()
    ..sort((a, b) => rank(a).compareTo(rank(b)));
  return [
    for (final i in order.take(count))
      ChoiceTask(
        topic: grammarTopic(lesson.id),
        item: '$i',
        question: lesson.exercises[i].prompt,
        options: lesson.exercises[i].options,
        correctIndex: lesson.exercises[i].correctIndex,
        explanation: lesson.exercises[i].explanation,
      ),
  ];
}
