import 'dart:async';

import 'package:flutter/widgets.dart';
import 'package:provider/provider.dart';

import 'controllers/dashboard_controller.dart';
import 'data/settings_repository.dart';
import 'screens/streak_celebration_screen.dart';
import 'services/notifications.dart';

/// Counts a finished exercise towards the streak, and celebrates it when it is
/// the first one of the day. A [grammarLesson] also gets its tick.
Future<void> finishExercise(BuildContext context,
    {String? grammarLesson}) async {
  final settings = context.read<SettingsRepository>();
  // Either one records the day; both would count the exercise twice.
  if (grammarLesson != null && !await settings.isGrammarDone(grammarLesson)) {
    await settings.setGrammarDone(grammarLesson);
  } else {
    await settings.markSessionDone();
  }
  unawaited(scheduleDailyStreakReminder(lastActivity: DateTime.now()));
  if (!context.mounted) return;
  await context.read<StatsStore>().refresh();
  if (context.mounted) await maybeCelebrateStreak(context);
}
