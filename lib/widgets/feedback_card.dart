import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'feedback_style.dart';

/// The verdict on an answer, right where the answer was given, with the one
/// button that moves on. Scrolls itself into view and taps the phone.
class FeedbackCard extends StatefulWidget {
  final FeedbackKind kind;
  final String title;
  final List<Widget> children;
  final String button;
  final VoidCallback? onNext;

  const FeedbackCard({
    super.key,
    required this.kind,
    required this.title,
    this.children = const [],
    required this.button,
    required this.onNext,
  });

  @override
  State<FeedbackCard> createState() => _FeedbackCardState();
}

class _FeedbackCardState extends State<FeedbackCard> {
  @override
  void initState() {
    super.initState();
    widget.kind == FeedbackKind.wrong
        ? HapticFeedback.heavyImpact()
        : HapticFeedback.lightImpact();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      Scrollable.ensureVisible(context,
          alignmentPolicy: ScrollPositionAlignmentPolicy.keepVisibleAtEnd,
          duration: const Duration(milliseconds: 200));
    });
  }

  @override
  Widget build(BuildContext context) {
    final (:bg, :fg) = feedbackColors(context, widget.kind);
    final icon = switch (widget.kind) {
      FeedbackKind.correct => Icons.check_circle,
      FeedbackKind.almost => Icons.info,
      _ => Icons.cancel,
    };
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: bg,
        border: Border.all(color: fg, width: 2),
        borderRadius: BorderRadius.circular(20),
      ),
      child: DefaultTextStyle.merge(
        style: TextStyle(color: fg, fontSize: 18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(children: [
              Icon(icon, color: fg, size: 32),
              const SizedBox(width: 12),
              Expanded(
                child: Text(widget.title,
                    style: const TextStyle(
                        fontSize: 22, fontWeight: FontWeight.w800)),
              ),
            ]),
            const SizedBox(height: 8),
            ...widget.children,
            const SizedBox(height: 16),
            FilledButton(onPressed: widget.onNext, child: Text(widget.button)),
          ],
        ),
      ),
    );
  }
}
