import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../l10n/tr.dart';
import '../level_choice.dart';
import '../models/vocab_word.dart';

/// The app-wide level, in one tap.
class LevelPicker extends StatelessWidget {
  final bool enabled;
  const LevelPicker({super.key, this.enabled = true});

  @override
  Widget build(BuildContext context) {
    final level = context.watch<LevelChoice>();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(tr('Level'), style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 8),
        SegmentedButton<CefrLevel>(
          segments: [
            for (final l in CefrLevel.values)
              ButtonSegment(value: l, label: Text(l.label)),
          ],
          selected: {level.value},
          onSelectionChanged: enabled ? (s) => level.set(s.first) : null,
        ),
      ],
    );
  }
}

/// What an AI exercise is about and how hard it is.
class TopicAndLevel extends StatelessWidget {
  final List<String> topics;
  final String topic;
  final ValueChanged<String> onTopic;

  const TopicAndLevel({
    super.key,
    required this.topics,
    required this.topic,
    required this.onTopic,
  });

  @override
  Widget build(BuildContext context) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const LevelPicker(),
          const SizedBox(height: 20),
          Text(tr('Topic'), style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 4,
            children: [
              for (final t in topics)
                ChoiceChip(
                  label: Text(tr(t)),
                  selected: topic == t,
                  onSelected: (_) => onTopic(t),
                ),
            ],
          ),
          const SizedBox(height: 20),
        ],
      );
}

/// A main button that shows it is busy.
class BusyButton extends StatelessWidget {
  final bool busy;
  final String label;
  final String busyLabel;
  final VoidCallback? onPressed;

  const BusyButton({
    super.key,
    required this.busy,
    required this.label,
    required this.busyLabel,
    required this.onPressed,
  });

  @override
  Widget build(BuildContext context) => FilledButton(
        onPressed: busy ? null : onPressed,
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            if (busy) ...[
              const SizedBox.square(
                  dimension: 20,
                  child: CircularProgressIndicator(strokeWidth: 3)),
              const SizedBox(width: 12),
            ],
            Flexible(child: Text(tr(busy ? busyLabel : label))),
          ],
        ),
      );
}
