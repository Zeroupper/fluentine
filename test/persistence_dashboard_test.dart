import 'package:flutter_test/flutter_test.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';
import 'package:fluentine/controllers/dashboard_controller.dart';
import 'package:fluentine/controllers/study_controller.dart';
import 'package:fluentine/data/app_database.dart';
import 'package:fluentine/data/settings_repository.dart';
import 'package:fluentine/data/srs_repository.dart';
import 'package:fluentine/data/vocab_repository.dart';
import 'package:fluentine/models/exam.dart';
import 'package:fluentine/models/review_state.dart';
import 'package:fluentine/models/vocab_word.dart';
import 'package:fluentine/services/session_builder.dart';

void main() {
  setUpAll(() {
    sqfliteFfiInit();
    databaseFactory = databaseFactoryFfi;
  });

  Future<Database> freshDb() => databaseFactory.openDatabase(
        inMemoryDatabasePath,
        options: OpenDatabaseOptions(version: 1, onCreate: AppDatabase.createSchema),
      );

  const word = VocabWord(
    id: 1,
    target: 'dog',
    known: ['kutya'],
    level: CefrLevel.a1,
    pos: 'noun',
  );
  final vocab = VocabRepository([word]);

  test('a completed card is persisted and shows up in the dashboard', () async {
    final db = await freshDb();
    final srs = SrsRepository(db);
    final now = DateTime(2026, 7, 3, 10);

    final controller = StudyController.withRepo(
      queue: const [SessionCard(1, Direction.toKnown)],
      lookup: (_) => word,
      srs: srs,
      clock: () => now,
    );

    await controller.check('kutya'); // correct
    await controller.proceed(); // advances -> finished

    // Persistence
    final states = await srs.allStates();
    expect(states.length, 1, reason: 'review_state row written');
    final times = await srs.reviewTimes();
    expect(times.length, 1, reason: 'review_log row written');

    // Dashboard reflects it
    final stats = await DashboardController.load(vocab, srs, SettingsRepository(db), now: now);
    expect(stats.reviewsToday, 1);
    expect(stats.learnedWords, 1);
    final a1 = stats.levels.firstWhere((l) => l.level == CefrLevel.a1);
    expect(a1.learned, 1);

    await db.close();
  });

  test('missed words come latest first, without the ones never missed',
      () async {
    final db = await freshDb();
    final srs = SrsRepository(db);
    final reviews = [(1, 1), (2, 5), (3, 3), (1, 5), (4, 1)]; // word, quality
    for (final (i, (word, quality)) in reviews.indexed) {
      await srs.save(ReviewState(wordId: word, direction: Direction.toKnown),
          quality: quality, reviewedAt: DateTime(2026, 7, 3, i));
    }
    expect(await srs.missedWordIds(limit: 20), [4, 3, 1]);
    expect(await srs.missedWordIds(limit: 1), [4]);
    await db.close();
  });

  test('practising the missed cards again saves nothing', () async {
    final db = await freshDb();
    final srs = SrsRepository(db);
    final session = StudyController.withRepo(
      queue: const [SessionCard(1, Direction.toKnown)],
      lookup: (_) => word,
      srs: srs,
    );
    for (final answer in ['macska', 'ló', 'kutya']) {
      await session.check(answer);
      await session.proceed();
    }
    expect(session.missed.single.answers, ['macska', 'ló']);
    expect(await srs.missCounts(), {'1:en_hu': 1}); // one session, not two
    final saved = await srs.allStates();

    final practice = session.practiceMissed();
    await practice.check('kutya');
    await practice.proceed();
    expect(practice.isFinished, isTrue);
    expect(practice.missed, isEmpty);
    expect(await srs.allStates(), saved);
    expect(await srs.reviewTimes(), hasLength(1));
    await db.close();
  });

  test('a forgotten card lapses even when it is recovered in the session',
      () async {
    final db = await freshDb();
    final srs = SrsRepository(db);
    final now = DateTime(2026, 7, 3, 10);
    await srs.save(ReviewState(
      wordId: 1,
      direction: Direction.toKnown,
      repetitions: 4,
      intervalDays: 30,
      dueAt: now,
    ));
    final controller = StudyController.withRepo(
      queue: const [SessionCard(1, Direction.toKnown)],
      lookup: (_) => word,
      srs: srs,
      clock: () => now,
    );

    await controller.check('macska');
    final lapsed = await srs.stateFor(1, Direction.toKnown);
    expect(lapsed.lapses, 1, reason: 'saved at once, so quitting keeps it');
    expect(lapsed.intervalDays, 0);

    await controller.proceed();
    await controller.check('kutya');
    await controller.proceed();
    expect(controller.isFinished, isTrue);
    expect(await srs.stateFor(1, Direction.toKnown), lapsed);
    expect(await srs.reviewTimes(), hasLength(1));

    await db.close();
  });

  test('sat exams are stored newest first and do not count as activity',
      () async {
    final db = await freshDb();
    final settings = SettingsRepository(db);

    ExamAttempt attempt(DateTime at, String level) => ExamAttempt(
          takenAt: at,
          exam: Exam(level: level, parts: [
            ExamPart(section: ExamSection.grammar, questions: [
              const ExamQuestion(id: 'g1', prompt: 'q', options: ['a', 'b']),
            ]),
          ]),
          answers: const {'g1': 'b'},
          marks: const [QuestionMark(id: 'g1', score: 100, expected: 'b')],
        );

    await settings.saveExamAttempt(attempt(DateTime(2026, 7, 3, 10), 'a1'));
    await settings.saveExamAttempt(attempt(DateTime(2026, 7, 30, 18), 'a2'));

    final history = await settings.examAttempts();
    expect(history.map((a) => a.exam.level), ['a2', 'a1']);
    expect(history.first.answers['g1'], 'b');
    expect(history.first.result.averagePercent, 100);

    // Exams live in the same settings table as the streak's activity rows;
    // the two must not read each other's keys.
    expect(await settings.activityTimes(), isEmpty);

    await db.close();
  });
}
