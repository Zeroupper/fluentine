import '../l10n/tr.dart';
import '../models/answer.dart';

/// Something the learner still gets wrong.
class WeakSpot {
  final String topic;

  /// Wrong answers since it was last right, newest first.
  final List<Answer> misses;

  /// On how many days it went wrong.
  final int badDays;

  /// The last day it was right before it went wrong again.
  final DateTime? knownOn;

  const WeakSpot(this.topic, this.misses, this.badDays, this.knownOn);

  bool get slipped => knownOn != null;
  bool get returning => badDays > 1;

  /// Why it is in the lesson, for the learner.
  String get reason => switch ((knownOn, returning)) {
        (final d?, true) =>
          tr('You knew this on {0}. Wrong on {1} different days.',
              [shortDate(d), badDays]),
        (final d?, false) => 
          tr('You knew this on {0}, then it slipped.', [shortDate(d)]),
        (null, true) => tr('Wrong on {0} different days.', [badDays]),
        (null, false) => tr('New mistake.'),
      };
}

/// Open problems, the most persistent first. One is closed by getting it right
/// first time, and comes back stronger if it goes wrong again after that.
/// [answers] are oldest first.
List<WeakSpot> findWeakSpots(List<Answer> answers, DateTime now) {
  final byTopic = <String, List<Answer>>{};
  for (final a in answers) {
    (byTopic[a.topic] ??= []).add(a);
  }
  final weekAgo = now.subtract(const Duration(days: 7));
  return [
    for (final MapEntry(key: topic, value: history) in byTopic.entries)
      if (_isRepeatable(topic)) ?_weakSpot(topic, history, weekAgo),
  ]..sort((a, b) {
      final byDays = (b.badDays + (b.slipped ? 1 : 0))
          .compareTo(a.badDays + (a.slipped ? 1 : 0));
      return byDays != 0
          ? byDays
          : b.misses.first.at.compareTo(a.misses.first.at);
    });
}

bool _isRepeatable(String topic) =>
    topic.startsWith(wordTopicPrefix) ||
    topic.startsWith(grammarTopicPrefix) ||
    topic.startsWith(sentenceTopicPrefix);

WeakSpot? _weakSpot(String topic, List<Answer> history, DateTime weekAgo) {
  final open = <String, List<Answer>>{}; // by item
  final good = <DateTime>{};
  final bad = <DateTime>{};
  for (final a in history) {
    if (!a.right) {
      (open[a.item] ??= []).add(a);
    } else if (a.firstTry) {
      open.remove(a.item);
    }
    // A lesson shows the answers first, so it proves nothing about knowing.
    if (a.firstTry && a.skill != Skill.lesson) {
      (a.right ? good : bad).add(dayOf(a.at));
    }
  }
  if (open.isEmpty) return null;

  final misses = open.values.expand((m) => m).toList()
    ..sort((a, b) => b.at.compareTo(a.at));
  final lastMiss = dayOf(misses.first.at);
  final knownOn = good
      .difference(bad)
      .where((d) => d.isBefore(lastMiss))
      .fold<DateTime?>(null, (a, b) => a == null || b.isAfter(a) ? b : a);
  if (knownOn == null && bad.length < 2 && misses.first.at.isBefore(weekAgo)) {
    return null; // an old one-off
  }
  return WeakSpot(topic, misses, bad.length, knownOn);
}

/// Mistakes in the learner's own sentences and exams. They never repeat word
/// for word, so it takes the AI to see what they have in common.
List<Answer> sentenceMistakes(List<Answer> answers, {required DateTime since}) =>
    [
      for (final a in answers)
        if (!a.right &&
            a.given.isNotEmpty &&
            a.at.isAfter(since) &&
            (a.skill == Skill.writing || a.skill == Skill.exam) &&
            // Without the text they ask about, these say nothing.
            a.topic != 'exam:reading' &&
            a.topic != 'exam:listening')
          a,
    ];

/// First tries between [from] and [to], in total and by skill.
({int right, int total, Map<Skill, ({int right, int total})> bySkill})
    firstTryScore(List<Answer> answers, DateTime from, DateTime to) {
  final bySkill = <Skill, ({int right, int total})>{};
  var right = 0, total = 0;
  for (final a in answers) {
    if (!a.firstTry || a.at.isBefore(from) || !a.at.isBefore(to)) continue;
    final s = bySkill[a.skill] ?? (right: 0, total: 0);
    final hit = a.right ? 1 : 0;
    bySkill[a.skill] = (right: s.right + hit, total: s.total + 1);
    right += hit;
    total++;
  }
  return (right: right, total: total, bySkill: bySkill);
}

DateTime dayOf(DateTime d) => DateTime(d.year, d.month, d.day);

const _months = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', //
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

String shortDate(DateTime d) => 
    tr('{0} {1}', [d.day, tr(_months[d.month - 1])]);
