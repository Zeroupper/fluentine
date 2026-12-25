import 'dart:math';

import 'package:flutter/material.dart';

/// Word tiles to make a sentence from. Tap a tile to add or remove it, or drag
/// it where it belongs. [picked] holds indexes into [tiles], in sentence order.
class SentenceBuilder extends StatelessWidget {
  final List<String> tiles;
  final List<int> picked;
  final ValueChanged<List<int>>? onChanged; // null locks the tiles

  const SentenceBuilder({
    super.key,
    required this.tiles,
    required this.picked,
    required this.onChanged,
  });

  /// Puts tile [id] where [onto] is, or at the end. Taking that index lands it
  /// after [onto] when moving forward and before it otherwise.
  void _place(int id, [int? onto]) {
    final at = onto == null ? picked.length : picked.indexOf(onto);
    final next = [...picked]..remove(id);
    next.insert(min(at, next.length), id);
    onChanged?.call(next);
  }

  void _remove(int id) => onChanged?.call([...picked]..remove(id));

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        DragTarget<int>(
          onAcceptWithDetails: (d) => _place(d.data),
          builder: (context, _, _) => Container(
            key: const Key('sentence'),
            constraints: const BoxConstraints(minHeight: 120),
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              border: Border.all(color: Theme.of(context).colorScheme.outline),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final id in picked)
                  DragTarget<int>(
                    onWillAcceptWithDetails: (d) => d.data != id,
                    onAcceptWithDetails: (d) => _place(d.data, id),
                    builder: (_, _, _) => _tile(id, () => _remove(id)),
                  ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        DragTarget<int>(
          onAcceptWithDetails: (d) => _remove(d.data),
          builder: (_, _, _) => Wrap(
            key: const Key('bank'),
            alignment: WrapAlignment.center,
            spacing: 8,
            runSpacing: 8,
            children: [
              for (var id = 0; id < tiles.length; id++)
                // A used tile keeps its place, so the others do not jump.
                Visibility(
                  visible: !picked.contains(id),
                  maintainSize: true,
                  maintainAnimation: true,
                  maintainState: true,
                  child: _tile(id, () => _place(id)),
                ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _tile(int id, VoidCallback onTap) {
    final chip = ActionChip(
      label: Text(tiles[id], style: const TextStyle(fontSize: 20)),
      onPressed: onChanged == null ? null : onTap,
    );
    if (onChanged == null) return chip;
    return Draggable<int>(
      data: id,
      feedback: Material(
        color: Colors.transparent,
        child: Chip(
            label: Text(tiles[id], style: const TextStyle(fontSize: 20))),
      ),
      childWhenDragging: Opacity(opacity: 0.3, child: chip),
      child: chip,
    );
  }
}
