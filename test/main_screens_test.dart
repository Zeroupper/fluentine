import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fluentine/app.dart';
import 'package:fluentine/controllers/dashboard_controller.dart';
import 'package:fluentine/data/answer_log.dart';
import 'package:fluentine/data/api_key_store.dart';
import 'package:fluentine/data/app_database.dart';
import 'package:fluentine/data/grammar_repository.dart';
import 'package:fluentine/data/settings_repository.dart';
import 'package:fluentine/data/srs_repository.dart';
import 'package:fluentine/data/vocab_repository.dart';
import 'package:fluentine/level_choice.dart';
import 'package:fluentine/models/vocab_word.dart';
import 'package:fluentine/screens/settings_screen.dart';
import 'package:fluentine/screens/study_screen.dart';
import 'package:fluentine/services/tts_service.dart';
import 'package:fluentine/text_scale.dart';
import 'package:fluentine/theme.dart';
import 'package:provider/provider.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

void main() {
  late SettingsRepository settings;

  /// Lets real database work finish, then draws the result.
  Future<void> settle(WidgetTester t) async {
    for (var i = 0; i < 5; i++) {
      await t.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 20)));
      await t.pump(const Duration(milliseconds: 300));
    }
  }

  /// The app on a small phone with the default text size; overflow fails.
  Future<void> open(WidgetTester t, {String? apiKey}) async {
    t.view
      ..physicalSize = const Size(360, 740)
      ..devicePixelRatio = 1;
    addTearDown(t.view.reset);
    FlutterSecureStorage.setMockInitialValues(
        {if (apiKey != null) 'openrouter_api_key': apiKey});
    for (final name in ['plugin.csdcorp.com/speech_to_text', 'flutter_tts']) {
      t.binding.defaultBinaryMessenger
          .setMockMethodCallHandler(MethodChannel(name), (_) async => null);
    }
    sqfliteFfiInit();
    databaseFactory = databaseFactoryFfi;
    final vocab = VocabRepository(const [
      VocabWord(
          id: 1,
          target: 'dog',
          known: ['kutya'],
          level: CefrLevel.a1,
          pos: 'noun'),
    ]);
    final providers = await t.runAsync(() async {
      await databaseFactory.deleteDatabase(inMemoryDatabasePath);
      final db = await databaseFactory.openDatabase(inMemoryDatabasePath,
          options: OpenDatabaseOptions(
              version: 1, onCreate: AppDatabase.createSchema));
      settings = SettingsRepository(db);
      final srs = SrsRepository(db);
      final stats = StatsStore(vocab, srs, settings);
      await stats.refresh();
      return [
        Provider.value(value: vocab),
        Provider.value(value: srs),
        Provider.value(value: settings),
        Provider(create: (_) => GrammarRepository()),
        Provider(create: (_) => TtsService()),
        ChangeNotifierProvider.value(value: stats),
        ChangeNotifierProvider.value(value: await AnswerLog.load(db, vocab)),
        ChangeNotifierProvider.value(value: await LevelChoice.load(settings)),
        ChangeNotifierProvider.value(value: await ApiKeyStore.load()),
        ChangeNotifierProvider.value(
            value: TextScale(settings, SettingsRepository.defaultTextScale)),
        ChangeNotifierProvider.value(
            value: ThemeChoice(settings, AppTheme.classic)),
      ];
    });
    await t.pumpWidget(
        MultiProvider(providers: providers!, child: const LearnApp()));
    await settle(t);
  }

  testWidgets('Practise words on Home starts the cards at once', (t) async {
    await open(t);
    await t.ensureVisible(find.text('Practise words'));
    await t.pump();
    await t.tap(find.text('Practise words'));
    await settle(t);
    expect(find.byType(StudyScreen), findsOneWidget);
  });

  testWidgets('without a key, Practice leads to Settings', (t) async {
    await open(t);
    await t.tap(find.text('Practice'));
    await settle(t);
    await t.tap(find.text('Open Settings'));
    await settle(t);
    expect(find.byType(SettingsScreen), findsOneWidget);
  });

  testWidgets('cards per session: a typed-in number stays, a tap changes it',
      (t) async {
    await open(t);
    await t.runAsync(() => settings.set(SettingsRepository.keySessionSize, '15'));
    await t.tap(find.byIcon(Icons.settings_outlined));
    await settle(t);
    final list = find.descendant(
        of: find.byType(SettingsScreen), matching: find.byType(Scrollable));
    await t.scrollUntilVisible(find.text('15'), 200, scrollable: list.first);
    await t.ensureVisible(find.text('30'));
    await t.pump();
    await t.tap(find.text('30'));
    await settle(t);
    expect(await t.runAsync(settings.sessionSize), 30);
  });

  testWidgets('Advanced opens', (t) async {
    await open(t);
    await t.tap(find.byIcon(Icons.settings_outlined));
    await settle(t);
    final list = find.descendant(
        of: find.byType(SettingsScreen), matching: find.byType(Scrollable));
    await t.scrollUntilVisible(find.text('Advanced'), 200,
        scrollable: list.first);
    await t.ensureVisible(find.text('Advanced'));
    await t.pump();
    await t.tap(find.text('Advanced'));
    await settle(t);
    expect(find.text('AI model'), findsOneWidget);
  });

  testWidgets('a saved key can be replaced without deleting it first',
      (t) async {
    await open(t, apiKey: 'sk-or-old');
    await t.tap(find.byIcon(Icons.settings_outlined));
    await settle(t);
    await t.ensureVisible(find.text('Replace'));
    await t.pump();
    await t.tap(find.text('Replace'));
    await settle(t);
    expect(find.text('sk-or-…'), findsOneWidget);
  });

  testWidgets('Cards counts again after the session size changed in Settings',
      (t) async {
    await open(t);
    await t.tap(find.text('Cards'));
    await settle(t);
    expect(find.text('Cards in this session: 1'), findsOneWidget);
    await t.tap(find.byIcon(Icons.settings_outlined));
    await settle(t);
    await t.runAsync(() => settings.set(SettingsRepository.keySessionSize, '0'));
    await t.pageBack();
    await settle(t);
    expect(find.text('Cards in this session: 0'), findsOneWidget);
  });
}
