import 'package:flutter/material.dart';

/// A ring filled to [value] (0-1) with the percentage inside.
class ProgressRing extends StatelessWidget {
  final double value;
  const ProgressRing(this.value, {super.key});

  @override
  Widget build(BuildContext context) {
    return SizedBox.square(
      dimension: 72,
      child: Stack(
        fit: StackFit.expand,
        children: [
          CircularProgressIndicator(
            value: value,
            strokeWidth: 8,
            backgroundColor:
                Theme.of(context).colorScheme.surfaceContainerHighest,
          ),
          Center(
            child: Text('${(value * 100).round()}%',
                style: const TextStyle(fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }
}
