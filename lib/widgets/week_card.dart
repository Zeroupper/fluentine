import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../data/answer_log.dart';
import '../l10n/tr.dart';
import '../screens/mistakes_screen.dart';
import '../services/weak_spots.dart';

/// The last seven days: how much was right first time, by skill, against the
/// week before.
class WeekCard extends StatelessWidget {
  const WeekCard({super.key});

  @override
  Widget build(BuildContext context) {
    final answers = context.watch<AnswerLog>().answers;
    final now = DateTime.now();
    final weekAgo = now.subtract(const Duration(days: 7));
    final week = firstTryScore(
        answers, weekAgo, now.add(const Duration(seconds: 1)));
    if (week.total == 0) return const SizedBox.shrink();
    final before = firstTryScore(
        answers, weekAgo.subtract(const Duration(days: 7)), weekAgo);
    final text = Theme.of(context).textTheme;
    final percent = _percent(week.right, week.total);
    final weakestFirst = week.bySkill.entries.toList()
      ..sort((a, b) => (a.value.right / a.value.total)
          .compareTo(b.value.right / b.value.total));
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(tr('Your week'), style: text.titleLarge),
            const SizedBox(height: 4),
            Text(
                [
                  tr('{0}% right first time', [percent]),
                  if (before.total > 0)
                    tr('{0}% the week before',
                        [_percent(before.right, before.total)]),
                ].join(', '),
                style: text.bodyLarge),
            const SizedBox(height: 12),
            for (final MapEntry(key: skill, value: s) in weakestFirst)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(children: [
                      Icon(skill.icon, size: 22),
                      const SizedBox(width: 8),
                      Expanded(child: Text(skill.label)),
                      Text('${s.right} / ${s.total}'),
                    ]),
                    const SizedBox(height: 4),
                    LinearProgressIndicator(value: s.right / s.total),
                  ],
                ),
              ),
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const MistakesScreen())),
              child: Text(tr('See all my mistakes')),
            ),
          ],
        ),
      ),
    );
  }

  int _percent(int right, int total) => (right / total * 100).round();
}
