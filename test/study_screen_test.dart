import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:learn_app/data/answer_log.dart';
import 'package:learn_app/controllers/study_controller.dart';
import 'package:learn_app/models/review_state.dart';
import 'package:learn_app/models/vocab_word.dart';
import 'package:learn_app/services/session_builder.dart';
import 'package:learn_app/services/tts_service.dart';
import 'package:learn_app/screens/study_screen.dart';
import 'package:learn_app/controllers/dashboard_controller.dart';
import 'package:learn_app/data/app_database.dart';
import 'package:learn_app/data/settings_repository.dart';
import 'package:learn_app/data/srs_repository.dart';
import 'package:learn_app/data/vocab_repository.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

void main() {
  late StatsStore stats;
  late SettingsRepository settings;
  late SrsRepository srs;

  const word = VocabWord(
    id: 1,
    target: 'dog',
    known: ['kutya'],
    level: CefrLevel.a1,
    pos: 'noun',
  );

  setUpAll(() async {
    sqfliteFfiInit();
    databaseFactory = databaseFactoryFfi;
    final db = await databaseFactory.openDatabase(
      inMemoryDatabasePath,
      options:
          OpenDatabaseOptions(version: 1, onCreate: AppDatabase.createSchema),
    );
    srs = SrsRepository(db);
    settings = SettingsRepository(db);
    // A session was already finished today, so completing this one is the
    // day's second — no streak screen over the summary this test checks.
    await settings.markSessionDone();
    stats = StatsStore(VocabRepository([word]), srs, settings);
    await stats.refresh();
  });

  StudyController makeController() => StudyController(
        queue: const [SessionCard(1, Direction.toKnown)],
        lookup: (_) => word,
        loadState: (id, dir) async =>
            ReviewState(wordId: id, direction: dir),
        saveReview: (_, _) async {},
      );

  Widget wrap(StudyController c) => MultiProvider(
        providers: [
          Provider<TtsService>(create: (_) => TtsService()),
          ChangeNotifierProvider(create: (_) => AnswerLog()),
          ChangeNotifierProvider<StatsStore>.value(value: stats),
          Provider<SettingsRepository>.value(value: settings),
          Provider<SrsRepository>.value(value: srs),
        ],
        child: MaterialApp(home: StudyScreen(controller: c)),
      );

  testWidgets('wrong answer requires acknowledgement, card returns, then finishes',
      (tester) async {
    // No microphone here.
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
        const MethodChannel('plugin.csdcorp.com/speech_to_text'),
        (_) async => false);
    await tester.pumpWidget(wrap(makeController()));
    await tester.pumpAndSettle();

    // Wrong answer.
    await tester.enterText(find.byType(TextField), 'cat');
    await tester.pump();
    await tester.tap(find.text('Check'));
    await tester.pumpAndSettle();

    expect(find.text('Incorrect'), findsOneWidget);
    expect(find.text('Got it'), findsOneWidget);
    expect(find.text('Next'), findsNothing); // must acknowledge, not skip

    // Acknowledge -> the failed card is re-queued and shown again.
    await tester.tap(find.text('Got it'));
    await tester.pumpAndSettle();
    expect(find.text('dog'), findsOneWidget);
    expect(find.byType(TextField), findsOneWidget);

    // Correct this time.
    await tester.enterText(find.byType(TextField), 'kutya');
    await tester.pump();
    await tester.tap(find.text('Check'));
    await tester.pumpAndSettle();
    expect(find.text('Correct!'), findsOneWidget);

    // Proceed -> session summary. runAsync because finishing a session writes
    // its completion marker and reloads stats through the real database.
    await tester.runAsync(() => tester.tap(find.text('Next')));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Done!'), findsOneWidget);
    expect(find.text('0 of 1 right first time'), findsOneWidget);
    expect(find.text('You wrote: cat'), findsOneWidget);

    // The missed word can be practised again straight away.
    // Its button waits for the session to be written to the real database.
    final practise = find.text('Practise this word again');
    bool enabled() => tester
        .widget<ButtonStyleButton>(find.ancestor(
            of: practise, matching: find.bySubtype<ButtonStyleButton>()))
        .enabled;
    for (var i = 0; i < 50 && !enabled(); i++) {
      await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 10)));
      await tester.pump();
    }
    await tester.tap(practise);
    await tester.pumpAndSettle();
    expect(find.text('dog'), findsOneWidget);
    expect(find.text("I don't know"), findsOneWidget);
  });
}
