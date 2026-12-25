import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../card_session.dart';
import '../course.dart';
import '../l10n/tr.dart';
import '../models/vocab_word.dart';
import '../widgets/app_shell.dart';

class StudySetupScreen extends StatefulWidget {
  const StudySetupScreen({super.key});

  @override
  State<StudySetupScreen> createState() => _StudySetupScreenState();
}

class _StudySetupScreenState extends State<StudySetupScreen> {
  CardChoice? _choice;

  @override
  void initState() {
    super.initState();
    CardChoice.load(context).then((c) {
      if (mounted) setState(() => _choice = c);
    });
  }

  void _choose(CardChoice choice) {
    setState(() => _choice = choice);
    choice.save(context.read());
  }

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final choice = _choice;
    // Recounts the cards when a session or Settings closes on top of this.
    ModalRoute.isCurrentOf(context);
    return AppShell(
      title: tr('Cards'),
      child: choice == null
          ? const SizedBox.shrink()
          : ListView(
              padding: const EdgeInsets.all(20),
              children: [
                Text(tr('I answer in'), style: text.titleMedium),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 4,
                  children: [
                    for (final (answerIn, label) in [
                      (AnswerIn.toKnown, tr(Course.current.known.label)),
                      (AnswerIn.toTarget, tr(Course.current.target.label)),
                      (AnswerIn.mixed, tr('Both')),
                    ])
                      ChoiceChip(
                        label: Text(label),
                        selected: choice.answerIn == answerIn,
                        onSelected: (_) =>
                            _choose(CardChoice(answerIn, choice.levels)),
                      ),
                  ],
                ),
                const SizedBox(height: 24),
                Text(tr('Level'), style: text.titleMedium),
                const SizedBox(height: 8),
                SegmentedButton<CefrLevel>(
                  multiSelectionEnabled: true,
                  segments: [
                    for (final level in CefrLevel.values)
                      ButtonSegment(value: level, label: Text(level.label)),
                  ],
                  selected: choice.levels,
                  onSelectionChanged: (levels) =>
                      _choose(CardChoice(choice.answerIn, levels)),
                ),
                const SizedBox(height: 24),
                FutureBuilder(
                  future: choice.queue(context),
                  builder: (_, cards) => Text(
                      tr('Cards in this session: {0}',
                          [cards.data?.length ?? 0]),
                      style: text.bodyLarge),
                ),
                const SizedBox(height: 12),
                FilledButton(
                    onPressed: () => choice.start(context), child: Text(tr('Start'))),
              ],
            ),
    );
  }
}
