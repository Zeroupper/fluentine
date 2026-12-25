import 'package:flutter/material.dart';

import 'feedback_style.dart';

class ErrorBox extends StatelessWidget {
  final String message;
  const ErrorBox(this.message, {super.key});

  @override
  Widget build(BuildContext context) {
    final c = feedbackColors(context, FeedbackKind.wrong);
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: c.bg,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(children: [
        Icon(Icons.error_outline, color: c.fg),
        const SizedBox(width: 8),
        Expanded(child: Text(message, style: TextStyle(color: c.fg))),
      ]),
    );
  }
}
