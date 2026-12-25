import 'dart:async';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:provider/provider.dart';

import 'app.dart';
import 'controllers/dashboard_controller.dart';
import 'course.dart';
import 'data/answer_log.dart';
import 'data/api_key_store.dart';
import 'data/app_database.dart';
import 'data/grammar_repository.dart';
import 'data/settings_repository.dart';
import 'data/srs_repository.dart';
import 'data/vocab_repository.dart';
import 'level_choice.dart';
import 'services/ai_service.dart';
import 'services/notifications.dart';
import 'services/tts_service.dart';
import 'text_scale.dart';
import 'theme.dart';

/// Opens the chosen course and shows it, replacing what was on screen.
Future<void> startApp() async {
  final app = await AppDatabase.open(Course.english);
  final course = Course.values.asNameMap()[
          await SettingsRepository(app).get(SettingsRepository.keyCourse)] ??
      Course.english;
  final db = await AppDatabase.open(course);
  final vocab = await VocabRepository.load(course);
  final settings = SettingsRepository(db, app: app);
  final srs = SrsRepository(db);
  final textScale = TextScale(
      settings,
      await settings.textScale(
          system: WidgetsBinding.instance.platformDispatcher.textScaleFactor));
  final answers = await AnswerLog.load(db, vocab);
  final level = await LevelChoice.load(settings);
  final theme = ThemeChoice(settings, AppTheme.byName(await settings.themeName()));
  final apiKey = await ApiKeyStore.load();
  final activity = await settings.activityTimes();
  Course.current = course;
  unawaited(scheduleDailyStreakReminder(
    lastActivity: activity.isEmpty
        ? null
        : activity.reduce((a, b) => a.isAfter(b) ? a : b),
  ));

  runApp(
    MultiProvider(
      key: UniqueKey(), // nothing on screen survives a switch or a restore
      providers: [
        Provider<VocabRepository>.value(value: vocab),
        Provider<SrsRepository>.value(value: srs),
        Provider<SettingsRepository>.value(value: settings),
        ChangeNotifierProvider<AnswerLog>.value(value: answers),
        ChangeNotifierProvider<LevelChoice>.value(value: level),
        ChangeNotifierProvider<TextScale>.value(value: textScale),
        ChangeNotifierProvider<ThemeChoice>.value(value: theme),
        ChangeNotifierProvider<ApiKeyStore>.value(value: apiKey),
        ChangeNotifierProvider<StatsStore>(
          create: (_) => StatsStore(vocab, srs, settings),
        ),
        Provider<GrammarRepository>(create: (_) => GrammarRepository()),
        Provider<TtsService>(
          create: (_) => TtsService(),
          dispose: (_, t) => t.stop(),
        ),
        Provider<AiService>(
          create: (ctx) => AiService(
            client: http.Client(),
            getApiKey: () async => apiKey.value,
            getModel: ctx.read<SettingsRepository>().model,
          ),
        ),
      ],
      child: const LearnApp(),
    ),
  );
}
