import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../data/answer_log.dart';
import '../data/api_key_store.dart';
import '../data/grammar_repository.dart';
import '../data/settings_repository.dart';
import '../data/vocab_repository.dart';
import '../l10n/tr.dart';
import '../models/answer.dart';
import '../screens/lesson_screen.dart';
import '../services/lesson_builder.dart';
import '../services/weak_spots.dart';

/// The way into the personal lesson, saying what it will be about.
class LessonCard extends StatefulWidget {
  const LessonCard({super.key});

  @override
  State<LessonCard> createState() => _LessonCardState();
}

class _LessonCardState extends State<LessonCard> {
  late Future<List<LessonPart>> _parts;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    context.watch<AnswerLog>();
    context.watch<ApiKeyStore>();
    _reload();
  }

  void _reload() {
    _parts = _build(context.read<AnswerLog>().answers,
        hasKey: context.read<ApiKeyStore>().hasKey);
  }

  Future<List<LessonPart>> _build(List<Answer> answers,
      {required bool hasKey}) async {
    final vocab = context.read<VocabRepository>();
    final grammar = context.read<GrammarRepository>();
    final fixed = await context.read<SettingsRepository>().sentencesFixedAt();
    final now = DateTime.now();
    final weekAgo = now.subtract(const Duration(days: 7));
    return buildLesson(
      spots: findWeakSpots(answers, now),
      ownSentences: hasKey
          ? sentenceMistakes(answers,
              since: fixed != null && fixed.isAfter(weekAgo) ? fixed : weekAgo)
          : const [],
      vocab: vocab,
      grammar: grammar,
    );
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final text = Theme.of(context)
        .textTheme
        .apply(bodyColor: colors.onPrimaryContainer);
    return FutureBuilder(
      future: _parts,
      builder: (context, snap) {
        final parts = snap.data;
        if (parts == null) return const SizedBox.shrink();
        return Card(
          color: colors.primaryContainer,
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(tr('Your personal lesson'), style: text.titleLarge),
                const SizedBox(height: 8),
                if (parts.isEmpty)
                  Text(
                      tr('Nothing to fix right now. What you get wrong while '
                      'practising turns into a lesson here.'),
                      style: text.bodyLarge)
                else ...[
                  Text(tr('From your own mistakes:'), style: text.bodyLarge),
                  const SizedBox(height: 8),
                  for (final part in parts)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 4),
                      child: Row(children: [
                        Icon(part.icon, color: colors.onPrimaryContainer),
                        const SizedBox(width: 12),
                        Expanded(
                            child: Text(part.title, style: text.titleMedium)),
                      ]),
                    ),
                  const SizedBox(height: 12),
                  FilledButton(
                    onPressed: () async {
                      await Navigator.of(context).push(MaterialPageRoute(
                          builder: (_) => LessonScreen(parts: parts)));
                      if (mounted) setState(_reload);
                    },
                    child: Text(tr('Start my lesson')),
                  ),
                ],
              ],
            ),
          ),
        );
      },
    );
  }
}
