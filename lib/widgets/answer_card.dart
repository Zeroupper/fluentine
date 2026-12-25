import 'package:flutter/material.dart';

import '../models/answer.dart';
import 'feedback_style.dart';

/// A logged mistake: the question, what was answered, and what is right.
class AnswerCard extends StatelessWidget {
  final Answer answer;
  final String note;
  final bool showSkill;

  const AnswerCard(this.answer,
      {super.key, required this.note, this.showSkill = false});

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (showSkill) ...[
              Row(children: [
                Icon(answer.skill.icon, size: 18),
                const SizedBox(width: 6),
                Text(answer.skill.label, style: text.bodySmall),
              ]),
              const SizedBox(height: 4),
            ],
            Text(answer.question, style: text.titleMedium),
            const SizedBox(height: 8),
            if (answer.given.isNotEmpty)
              _line(context, FeedbackKind.wrong, Icons.close, answer.given),
            _line(context, FeedbackKind.correct, Icons.check, answer.correct),
            if (note.isNotEmpty) ...[
              const SizedBox(height: 4),
              Text(note, style: text.bodySmall),
            ],
          ],
        ),
      ),
    );
  }

  Widget _line(
      BuildContext context, FeedbackKind kind, IconData icon, String text) {
    final color = feedbackColors(context, kind).fg;
    return Padding(
      padding: const EdgeInsets.only(bottom: 4),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: color),
          const SizedBox(width: 8),
          Expanded(
            child: Text(text,
                style: TextStyle(
                    color: color, fontSize: 17, fontWeight: FontWeight.w600)),
          ),
        ],
      ),
    );
  }
}
