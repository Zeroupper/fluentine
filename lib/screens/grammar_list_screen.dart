import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../data/answer_log.dart';
import '../data/grammar_repository.dart';
import '../data/settings_repository.dart';
import '../l10n/tr.dart';
import '../models/answer.dart';
import '../models/grammar_lesson.dart';
import '../models/vocab_word.dart';
import '../services/weak_spots.dart';
import 'grammar_lesson_screen.dart';
import '../widgets/app_shell.dart';

class GrammarListScreen extends StatefulWidget {
  const GrammarListScreen({super.key});

  @override
  State<GrammarListScreen> createState() => _GrammarListScreenState();
}

class _GrammarListScreenState extends State<GrammarListScreen> {
  late Future<List<GrammarLessonMeta>> _index;

  @override
  void initState() {
    super.initState();
    _index = context.read<GrammarRepository>().loadIndex();
  }

  @override
  Widget build(BuildContext context) {
    final settings = context.read<SettingsRepository>();
    final weak = {
      for (final s in findWeakSpots(
          context.watch<AnswerLog>().answers, DateTime.now()))
        s.topic,
    };
    return AppShell(
      title: tr('Grammar'),
      child: FutureBuilder<List<GrammarLessonMeta>>(
        future: _index,
        builder: (context, snap) {
          if (!snap.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final lessons = snap.data!;
          return ListView(
            children: [
              for (final level in CefrLevel.values)
                ..._levelSection(context, settings, weak, level,
                    lessons.where((l) => l.level == level).toList()),
            ],
          );
        },
      ),
    );
  }

  List<Widget> _levelSection(BuildContext context, SettingsRepository settings,
      Set<String> weak, CefrLevel level, List<GrammarLessonMeta> lessons) {
    if (lessons.isEmpty) return const [];
    return [
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 4),
        child: Text(level.label,
            style: Theme.of(context)
                .textTheme
                .titleLarge
                ?.copyWith(color: Theme.of(context).colorScheme.primary)),
      ),
      for (final l in lessons)
        FutureBuilder<bool>(
          future: settings.isGrammarDone(l.id),
          builder: (context, s) => ListTile(
            leading: Icon(
                s.data == true ? Icons.check_circle : Icons.circle_outlined,
                size: 28),
            title: Text(l.title,
                style: Theme.of(context).textTheme.titleMedium),
            subtitle: Text(l.subtitle),
            trailing: weak.contains(grammarTopic(l.id))
                ? Text(tr('Needs work'),
                    style: TextStyle(
                        color: Theme.of(context).colorScheme.error,
                        fontWeight: FontWeight.w700))
                : null,
            onTap: () async {
              await Navigator.of(context).push(MaterialPageRoute(
                  builder: (_) => GrammarLessonScreen(meta: l)));
              setState(() {}); // refresh completion ticks
            },
          ),
        ),
    ];
  }
}
