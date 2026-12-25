import 'package:flutter/foundation.dart';
import 'package:sqflite/sqflite.dart';

import '../models/answer.dart';
import '../models/review_state.dart';
import 'vocab_repository.dart';

/// Every answer given anywhere in the app, oldest first. Kept in memory, so
/// screens can read it without waiting; without a database it is only that.
class AnswerLog extends ChangeNotifier {
  AnswerLog([this._db]);

  final Database? _db;
  final List<Answer> _answers = [];

  /// Older answers stay in the database but no longer shape the lessons.
  static const _window = Duration(days: 180);

  List<Answer> get answers => _answers;

  static Future<AnswerLog> load(Database db, VocabRepository vocab) async {
    final since = DateTime.now().subtract(_window).millisecondsSinceEpoch;
    final rows = await db.query('answer_log',
        where: 'answered_at >= ?', whereArgs: [since], orderBy: 'answered_at, id');
    return AnswerLog(db)
      .._answers.addAll(
          rows.map((r) => _named(Answer.fromRow(r), vocab)).nonNulls);
  }

  /// Reviews from before this log existed only know their card, so their texts
  /// come from the word list. Null when the word is gone.
  static Answer? _named(Answer a, VocabRepository vocab) {
    if (a.question.isNotEmpty || !a.topic.startsWith(wordTopicPrefix)) return a;
    final [id, dir] = a.topic.substring(wordTopicPrefix.length).split(':');
    final word = vocab.byId(int.parse(id));
    if (word == null) return null;
    final toKnown = Direction.fromCode(dir) == Direction.toKnown;
    return Answer(
      skill: a.skill,
      topic: a.topic,
      question: toKnown ? word.target : word.known.first,
      given: a.given,
      correct: toKnown ? word.known.join(', ') : word.target,
      right: a.right,
      firstTry: a.firstTry,
      at: a.at,
    );
  }

  Future<void> add(Answer answer) async {
    _answers.add(answer);
    notifyListeners();
    await _db?.insert('answer_log', answer.toRow());
  }
}
