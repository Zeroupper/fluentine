import 'package:flutter/material.dart';

import 'feedback_style.dart';

/// A question with large options. Once one is [chosen], the right one gets a
/// tick and a wrong choice a cross, not just a colour.
class ChoiceQuestion extends StatelessWidget {
  final String question;
  final List<String> options;
  final int correctIndex;
  final int? chosen;
  final ValueChanged<int> onChosen;

  const ChoiceQuestion({
    super.key,
    required this.question,
    required this.options,
    required this.correctIndex,
    required this.chosen,
    required this.onChosen,
  });

  @override
  Widget build(BuildContext context) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(question, style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 16),
          for (var i = 0; i < options.length; i++) _option(context, i),
        ],
      );

  Widget _option(BuildContext context, int i) {
    final kind = switch (chosen) {
      null => null,
      _ when i == correctIndex => FeedbackKind.correct,
      final c when c == i => FeedbackKind.wrong,
      _ => null,
    };
    final colors = kind == null ? null : feedbackColors(context, kind);
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: OutlinedButton(
        onPressed: chosen == null ? () => onChosen(i) : null,
        style: OutlinedButton.styleFrom(
          alignment: Alignment.centerLeft,
          padding: const EdgeInsets.all(16),
          foregroundColor: Theme.of(context).colorScheme.onSurface,
          disabledBackgroundColor: colors?.bg,
          disabledForegroundColor:
              colors?.fg ?? Theme.of(context).colorScheme.onSurface,
          side: colors == null ? null : BorderSide(color: colors.fg, width: 2),
        ),
        child: Row(children: [
          Expanded(child: Text(options[i])),
          if (kind != null)
            Icon(kind == FeedbackKind.correct ? Icons.check : Icons.close),
        ]),
      ),
    );
  }
}
