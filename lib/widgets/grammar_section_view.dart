import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/grammar_lesson.dart';
import '../services/tts_service.dart';

/// A grammar rule with its examples; tap one to hear it.
class GrammarSectionView extends StatelessWidget {
  final GrammarSection section;
  const GrammarSectionView(this.section, {super.key});

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(section.heading, style: text.titleMedium),
            const SizedBox(height: 8),
            Text(section.body),
            for (final ex in section.examples)
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(Icons.volume_up),
                title: Text(ex.target),
                subtitle: Text(ex.known),
                onTap: () => context.read<TtsService>().speak(ex.target),
              ),
          ],
        ),
      ),
    );
  }
}
