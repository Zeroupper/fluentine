import 'package:flutter/material.dart';

import '../controllers/dashboard_controller.dart';
import '../l10n/tr.dart';

class LevelProgressCard extends StatelessWidget {
  final LevelStat stat;
  const LevelProgressCard({super.key, required this.stat});

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(stat.level.label,
                    style: const TextStyle(
                        fontSize: 18, fontWeight: FontWeight.bold)),
                Text(tr('{0} / {1} learned', [stat.learned, stat.total])),
              ],
            ),
            const SizedBox(height: 8),
            LinearProgressIndicator(value: stat.progress),
            const SizedBox(height: 4),
            Text(tr('{0} mastered', [stat.mastered]),
                style: Theme.of(context).textTheme.bodySmall),
          ],
        ),
      ),
    );
  }
}
