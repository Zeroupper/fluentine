import 'package:flutter/material.dart';

import '../controllers/study_controller.dart';
import '../l10n/tr.dart';
import 'feedback_card.dart';
import 'feedback_style.dart';

/// The verdict on a word: green for right, amber for a slip in spelling, red
/// for wrong.
class AnswerFeedbackBanner extends StatelessWidget {
  final StudyPhase phase;
  final StudyPrompt prompt;
  final String userAnswer;
  final void Function(String text) onSpeak;
  final VoidCallback onProceed;

  const AnswerFeedbackBanner({
    super.key,
    required this.phase,
    required this.prompt,
    required this.userAnswer,
    required this.onSpeak,
    required this.onProceed,
  });

  @override
  Widget build(BuildContext context) {
    final wrong = phase == StudyPhase.wrong;
    final (kind, title) = switch (phase) {
      StudyPhase.correct => (FeedbackKind.correct, tr('Correct!')),
      StudyPhase.almost => (FeedbackKind.almost, tr('Almost! Look closely')),
      _ when userAnswer.trim().isEmpty => (FeedbackKind.wrong, tr('The answer is')),
      _ => (FeedbackKind.wrong, tr('Incorrect')),
    };
    return FeedbackCard(
      kind: kind,
      title: title,
      button: wrong ? tr('Got it') : tr('Next'),
      onNext: onProceed,
      children: [
        if (wrong && userAnswer.trim().isNotEmpty)
          Text(userAnswer,
              style: const TextStyle(decoration: TextDecoration.lineThrough)),
        _spoken(prompt.answerText, prompt.targetText, FontWeight.w800, 24),
      ],
    );
  }

  Widget _spoken(String text, String spoken, FontWeight weight, double size) =>
      Row(children: [
        Flexible(
          child:
              Text(text, style: TextStyle(fontWeight: weight, fontSize: size)),
        ),
        IconButton(
          tooltip: tr('Listen'),
          icon: const Icon(Icons.volume_up),
          onPressed: () => onSpeak(spoken),
        ),
      ]);
}
