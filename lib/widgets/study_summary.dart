import 'package:flutter/material.dart';

import '../controllers/study_controller.dart';
import '../l10n/tr.dart';
import 'feedback_style.dart';
import 'progress_ring.dart';

/// What a finished card session was worth, and the words to work on.
class StudySummary extends StatelessWidget {
  final int totalCards;
  final List<MissedCard> missed;

  /// Card key -> how many sessions it was missed in, this one included.
  final Map<String, int> missCounts;

  final int learned;
  final int mastered;
  final int stillDue;
  final void Function(String text) onSpeak;
  final VoidCallback? onPractise;
  final VoidCallback onBack;

  const StudySummary({
    super.key,
    required this.totalCards,
    required this.missed,
    required this.missCounts,
    required this.learned,
    required this.mastered,
    required this.stillDue,
    required this.onSpeak,
    required this.onPractise,
    required this.onBack,
  });

  @override
  Widget build(BuildContext context) {
    final worstFirst = [...missed]..sort((a, b) {
        final bySessions = _sessions(b).compareTo(_sessions(a));
        return bySessions != 0
            ? bySessions
            : b.answers.length.compareTo(a.answers.length);
      });
    return SafeArea(
      child: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          _result(context),
          const SizedBox(height: 12),
          if (missed.isEmpty)
            FilledButton(onPressed: onBack, child: Text(tr('Back')))
          else ...[
            FilledButton(
              onPressed: onPractise,
              child: Text(missed.length == 1
                  ? tr('Practise this word again')
                  : tr('Practise these {0} again', [missed.length])),
            ),
            const SizedBox(height: 20),
            Text(tr('Words to work on'),
                style: Theme.of(context).textTheme.titleLarge),
            for (final m in worstFirst) _missedCard(context, m),
          ],
        ],
      ),
    );
  }

  int _sessions(MissedCard m) => missCounts[m.card.key] ?? 0;

  Widget _result(BuildContext context) {
    final right = totalCards - missed.length;
    final notes = [
      if (learned > 0) 
        learned == 1
            ? tr('1 new word learned')
            : tr('{0} new words learned', [learned]),
      if (mastered > 0) tr('{0} mastered', [mastered]),
      if (stillDue > 0) 
        stillDue == 1
            ? tr('1 card still due')
            : tr('{0} cards still due', [stillDue]),
    ];
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Row(
          children: [
            ProgressRing(totalCards == 0 ? 1 : right / totalCards),
            const SizedBox(width: 20),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                      tr('{0} of {1} right first time', [right, totalCards]),
                      style: Theme.of(context).textTheme.titleMedium),
                  for (final note in notes) ...[
                    const SizedBox(height: 4),
                    Text(note, style: Theme.of(context).textTheme.bodySmall),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _missedCard(BuildContext context, MissedCard m) {
    final wrong = feedbackColors(context, FeedbackKind.wrong).fg;
    final tries = m.answers.length;
    final written =
        m.answers.map((a) => a.trim()).where((a) => a.isNotEmpty).toSet();
    final sessions = _sessions(m);
    return Card(
      child: ListTile(
        title: Text.rich(TextSpan(
          text: m.prompt.promptText,
          style: const TextStyle(fontWeight: FontWeight.bold),
          children: [
            TextSpan(
              text: '  ${m.prompt.answerText}',
              style: TextStyle(
                  color: feedbackColors(context, FeedbackKind.correct).fg),
            ),
          ],
        )),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (written.isNotEmpty)
              Text(tr('You wrote: {0}', [written.join(', ')]),
                  style: TextStyle(color: wrong)),
            if (tries > 1 || sessions > 1)
              Text([
                if (tries > 1) tr('Wrong {0} times', [tries]),
                if (sessions > 1) tr('Missed in {0} sessions', [sessions]),
              ].join(' · ')),
          ],
        ),
        trailing: IconButton(
          tooltip: tr('Listen'),
          icon: const Icon(Icons.volume_up),
          onPressed: () => onSpeak(m.prompt.targetText),
        ),
      ),
    );
  }
}
