import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../data/answer_log.dart';
import '../l10n/tr.dart';
import '../models/answer.dart';
import '../services/weak_spots.dart';
import '../widgets/answer_card.dart';

/// Every wrong answer, newest first.
class MistakesScreen extends StatefulWidget {
  const MistakesScreen({super.key});

  @override
  State<MistakesScreen> createState() => _MistakesScreenState();
}

class _MistakesScreenState extends State<MistakesScreen> {
  Skill? _only;

  @override
  Widget build(BuildContext context) {
    final wrong = [
      for (final a in context.watch<AnswerLog>().answers.reversed)
        if (!a.right) a,
    ];
    final skills = {for (final a in wrong) a.skill};
    final shown =
        _only == null ? wrong : wrong.where((a) => a.skill == _only).toList();
    return Scaffold(
      appBar: AppBar(title: Text(tr('My mistakes'))),
      body: wrong.isEmpty
          ? Center(child: Text(tr('No mistakes yet.')))
          : ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount: shown.length + 1,
              itemBuilder: (context, i) =>
                  i == 0 ? _filter(skills) : _mistake(shown, i - 1),
            ),
    );
  }

  Widget _filter(Set<Skill> skills) => Wrap(
        spacing: 8,
        runSpacing: 4,
        children: [
          for (final s in [null, ...skills])
            ChoiceChip(
              label: Text(s?.label ?? tr('All')),
              selected: _only == s,
              onSelected: (_) => setState(() => _only = s),
            ),
        ],
      );

  Widget _mistake(List<Answer> shown, int i) {
    final a = shown[i];
    final newDay = i == 0 || dayOf(shown[i - 1].at) != dayOf(a.at);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (newDay)
          Padding(
            padding: const EdgeInsets.only(top: 16, bottom: 4),
            child: Text(
                dayOf(a.at) == dayOf(DateTime.now())
                    ? tr('Today')
                    : shortDate(a.at),
                style: Theme.of(context).textTheme.titleMedium),
          ),
        AnswerCard(a, note: a.note, showSkill: true),
      ],
    );
  }
}
