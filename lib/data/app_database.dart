import 'dart:io';
import 'dart:typed_data';

import 'package:path/path.dart' as p;
import 'package:sqflite/sqflite.dart';

import '../course.dart';

/// Opens the on-device SQLite database and keeps its schema current.
/// Every course has its own.
/// Only mutable state lives here; vocabulary is a bundled JSON asset.
class AppDatabase {
  static Future<Database> open(Course course) async =>
      _openAt(await _path(course));

  static Future<String> _path(Course course) async =>
      p.join(await getDatabasesPath(), course.database);

  static Future<Database> _openAt(String path) => openDatabase(
      path,
      version: 3,
      onConfigure: (db) => db.execute('PRAGMA foreign_keys = ON'),
      onCreate: createSchema,
      onUpgrade: upgrade,
    );

  /// All progress in [course], as a file for [restore].
  static Future<Uint8List> backup(Course course) async {
    final copy = '${await _path(course)}.backup';
    await deleteDatabase(copy);
    await (await open(course)).execute('VACUUM INTO ?', [copy]);
    final bytes = await File(copy).readAsBytes();
    await deleteDatabase(copy);
    return bytes;
  }

  /// Replaces all progress in [course] with a [backup], also one from an older
  /// version. Throws, leaving the progress as it was, if the file is not one.
  static Future<void> restore(Course course, Uint8List backup) async {
    final path = await _path(course);
    final incoming = '$path.incoming';
    await deleteDatabase(incoming);
    await File(incoming).writeAsBytes(backup, flush: true);
    try {
      final db = await openDatabase(incoming, readOnly: true);
      try {
        for (final table in ['review_state', 'review_log', 'settings']) {
          await db.query(table, limit: 1);
        }
      } finally {
        await db.close();
      }
      await (await _openAt(incoming)).close(); // brings it up to date
    } catch (_) {
      await deleteDatabase(incoming);
      rethrow;
    }
    await deleteDatabase(path); // also closes it
    await File(incoming).rename(path);
  }

  static Future<void> createSchema(Database db, int version) async {
    await db.execute('''
      CREATE TABLE review_state (
        word_id INTEGER NOT NULL,
        direction TEXT NOT NULL,
        repetitions INTEGER NOT NULL DEFAULT 0,
        ease_factor REAL NOT NULL DEFAULT 2.5,
        interval_days INTEGER NOT NULL DEFAULT 0,
        due_at INTEGER,
        lapses INTEGER NOT NULL DEFAULT 0,
        last_reviewed_at INTEGER,
        PRIMARY KEY (word_id, direction)
      )
    ''');
    await db.execute('CREATE INDEX idx_review_state_due ON review_state(due_at)');
    await db.execute('''
      CREATE TABLE review_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        word_id INTEGER NOT NULL,
        direction TEXT NOT NULL,
        reviewed_at INTEGER NOT NULL,
        quality INTEGER NOT NULL
      )
    ''');
    await db.execute('CREATE INDEX idx_review_log_at ON review_log(reviewed_at)');
    await db.execute('CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT)');
    await _createAnswerLog(db);
  }

  static Future<void> _createAnswerLog(Database db) async {
    await db.execute('''
      CREATE TABLE answer_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        skill TEXT NOT NULL,
        topic TEXT NOT NULL,
        item TEXT NOT NULL,
        question TEXT NOT NULL,
        given TEXT NOT NULL,
        correct TEXT NOT NULL,
        note TEXT NOT NULL,
        is_right INTEGER NOT NULL,
        first_try INTEGER NOT NULL,
        answered_at INTEGER NOT NULL
      )
    ''');
    await db.execute('CREATE INDEX idx_answer_log_at ON answer_log(answered_at)');
  }

  static Future<void> upgrade(Database db, int from, int to) async {
    if (from < 2) {
      await _createAnswerLog(db);
      // Start the log with the card reviews so far. Version 1 kept one row per
      // card and session; quality 3 was wrong first, then right on the repeat.
      await db.execute('''
        INSERT INTO answer_log (skill, topic, item, question, given, correct,
                                note, is_right, first_try, answered_at)
        SELECT 'words', 'word:' || word_id || ':' || direction, '', '', '', '',
               '', quality > 3, 1, reviewed_at
        FROM review_log ORDER BY id
      ''');
      // Version 1 also scheduled those failed cards as if they were known.
      await db.execute('''
        UPDATE review_state
        SET repetitions = 0, interval_days = 0, due_at = last_reviewed_at
        WHERE 3 = (SELECT quality FROM review_log l
                   WHERE l.word_id = review_state.word_id
                     AND l.direction = review_state.direction
                   ORDER BY l.id DESC LIMIT 1)
      ''');
    }
    if (from < 3) {
      // Saved exams lost the "_hu" in their keys when a second course came.
      await db.execute('''
        UPDATE settings SET value = replace(value, '_hu":', '":')
        WHERE key LIKE 'exam_attempt:%'
      ''');
    }
  }
}
