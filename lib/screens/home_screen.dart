import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../controllers/dashboard_controller.dart';
import '../l10n/tr.dart';
import '../widgets/app_shell.dart';
import '../widgets/lesson_card.dart';
import '../widgets/level_progress_card.dart';
import '../widgets/progress_ring.dart';
import '../widgets/week_card.dart';
import 'study_setup_screen.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final s = context.watch<StatsStore>().stats;
    return AppShell(
      title: tr('Home'),
      showSettings: true,
      child: s == null
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                const LessonCard(),
                _words(context, s),
                const WeekCard(),
                for (final level in s.levels) LevelProgressCard(stat: level),
              ],
            ),
    );
  }

  Widget _words(BuildContext context, DashboardStats s) {
    final text = Theme.of(context).textTheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(children: [
              ProgressRing(s.overallProgress),
              const SizedBox(width: 20),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                        tr('{0} / {1} words learned',
                            [s.learnedWords, s.totalWords]),
                        style: text.titleMedium),
                    const SizedBox(height: 4),
                    Text(tr('{0} mastered', [s.masteredWords])),
                    if (s.dueCount > 0) 
                      Text(tr('{0} to repeat today', [s.dueCount])),
                  ],
                ),
              ),
            ]),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                  builder: (_) => const StudySetupScreen())),
              child: Text(tr('Practise words')),
            ),
          ],
        ),
      ),
    );
  }
}
