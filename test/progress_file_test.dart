import 'dart:io';
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:fluentine/course.dart';
import 'package:fluentine/data/app_database.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

void main() {
  late Directory dir;

  setUp(() async {
    sqfliteFfiInit();
    databaseFactory = databaseFactoryFfi;
    dir = await Directory.systemTemp.createTemp('progress');
    await databaseFactory.setDatabasesPath(dir.path);
  });
  tearDown(() async {
    await (await AppDatabase.open(Course.english)).close();
    await dir.delete(recursive: true);
  });

  Future<List<Object?>> words() async =>
      (await (await AppDatabase.open(Course.english)).query('review_state'))
          .map((row) => row['word_id'])
          .toList();

  Future<void> learn(Database db, int word) => db.insert('review_state',
      {'word_id': word, 'direction': 'en_hu', 'last_reviewed_at': 1});

  test('a backup brings back the progress it was made from', () async {
    await learn(await AppDatabase.open(Course.english), 1);
    final backup = await AppDatabase.backup(Course.english);
    await learn(await AppDatabase.open(Course.english), 2);
    await AppDatabase.restore(Course.english, backup);
    expect(await words(), [1]);
  });

  test('takes the database of the old learn_app 1.1.0', () async {
    final old = await openDatabase('${dir.path}/old.db', version: 1,
        onCreate: (db, _) async {
      await AppDatabase.createSchema(db, 1);
      await db.execute('DROP TABLE answer_log'); // came in version 2
    });
    await learn(old, 7);
    await old.insert('review_log',
        {'word_id': 7, 'direction': 'en_hu', 'reviewed_at': 1, 'quality': 5});
    await old.insert('settings', {'key': 'session_done:1', 'value': '1'});
    await old.close();

    await AppDatabase.restore(
        Course.english, await File('${dir.path}/old.db').readAsBytes());
    final db = await AppDatabase.open(Course.english);
    expect(await words(), [7]);
    expect((await db.query('answer_log')).single['topic'], 'word:7:en_hu');
    expect((await db.query('settings')).single['key'], 'session_done:1');
  });

  test('any other file is refused and changes nothing', () async {
    await learn(await AppDatabase.open(Course.english), 1);
    for (final bytes in [Uint8List(0), Uint8List.fromList(List.filled(5000, 65))]) {
      await expectLater(
          AppDatabase.restore(Course.english, bytes), throwsA(anything));
      expect(await words(), [1]);
    }
  });
}
