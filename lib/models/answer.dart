import 'package:flutter/material.dart';

import '../l10n/tr.dart';

/// What was being practised when an answer was given.
enum Skill {
  words('Words', Icons.style),
  grammar('Grammar', Icons.school),
  speaking('Speaking', Icons.mic),
  rolePlay('Role-play', Icons.forum),
  writing('Writing', Icons.edit_note),
  reading('Reading', Icons.menu_book),
  listening('Listening', Icons.headphones),
  exam('Exam', Icons.workspace_premium),
  lesson('Your lesson', Icons.track_changes);

  const Skill(this._label, this.icon);

  final String _label;
  String get label => tr(_label);
  final IconData icon;
}

/// One answer the learner gave, right or wrong.
class Answer {
  final Skill skill;

  /// What it practises. The same topic going wrong again is a returning
  /// problem. See [wordTopic], [grammarTopic] and [sentenceTopic].
  final String topic;

  /// The exact task, where a topic has several.
  final String item;

  final String question;
  final String given; // empty = did not know
  final String correct;
  final String note; // why
  final bool right;

  /// False for a repeat, with the answer still fresh from the screen.
  final bool firstTry;
  final DateTime at;

  Answer({
    required this.skill,
    required this.topic,
    this.item = '',
    required this.question,
    required this.given,
    required this.correct,
    this.note = '',
    required this.right,
    this.firstTry = true,
    DateTime? at,
  }) : at = at ?? DateTime.now();

  Answer.fromRow(Map<String, Object?> r)
      : skill = Skill.values.byName(r['skill'] as String),
        topic = r['topic'] as String,
        item = r['item'] as String,
        question = r['question'] as String,
        given = r['given'] as String,
        correct = r['correct'] as String,
        note = r['note'] as String,
        right = r['is_right'] == 1,
        firstTry = r['first_try'] == 1,
        at = DateTime.fromMillisecondsSinceEpoch(r['answered_at'] as int);

  Map<String, Object?> toRow() => {
        'skill': skill.name,
        'topic': topic,
        'item': item,
        'question': question,
        'given': given,
        'correct': correct,
        'note': note,
        'is_right': right ? 1 : 0,
        'first_try': firstTry ? 1 : 0,
        'answered_at': at.millisecondsSinceEpoch,
      };
}

const wordTopicPrefix = 'word:';
const grammarTopicPrefix = 'grammar:';
const sentenceTopicPrefix = 'say:';

/// [cardKey] is a session card's key, e.g. `12:en_hu`.
String wordTopic(String cardKey) => '$wordTopicPrefix$cardKey';
String grammarTopic(String lessonId) => '$grammarTopicPrefix$lessonId';
String sentenceTopic(String sentence) => '$sentenceTopicPrefix$sentence';
