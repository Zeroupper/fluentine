import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../controllers/study_controller.dart';
import '../course.dart';
import '../data/settings_repository.dart';
import '../data/srs_repository.dart';
import '../data/vocab_repository.dart';
import '../l10n/tr.dart';
import '../level_choice.dart';
import '../models/review_state.dart';
import '../models/vocab_word.dart';
import '../services/session_builder.dart';
import 'study_screen.dart';
import '../widgets/app_shell.dart';

enum _DirChoice { toKnown, toTarget, mixed }

class StudySetupScreen extends StatefulWidget {
  const StudySetupScreen({super.key});

  @override
  State<StudySetupScreen> createState() => _StudySetupScreenState();
}

class _StudySetupScreenState extends State<StudySetupScreen> {
  _DirChoice _dir = _DirChoice.toKnown;
  late final Set<CefrLevel> _levels = {context.read<LevelChoice>().value};
  late final SettingsRepository _settings = context.read();
  bool _loaded = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  /// Brings back the last choices.
  Future<void> _load() async {
    final dir = await _settings.get(SettingsRepository.keyCardDirection);
    final levels = await _settings.get(SettingsRepository.keyCardLevels);
    if (!mounted) return;
    setState(() {
      _dir = _DirChoice.values.asNameMap()[dir] ?? _dir;
      final saved =
          levels?.split(',').map((l) => CefrLevel.values.byName(l)).toSet();
      if (saved != null) {
        _levels
          ..clear()
          ..addAll(saved);
      }
      _loaded = true;
    });
  }

  void _choose(VoidCallback change) {
    setState(change);
    _settings.set(SettingsRepository.keyCardDirection, _dir.name);
    _settings.set(SettingsRepository.keyCardLevels,
        _levels.map((l) => l.name).join(','));
  }

  List<Direction> get _directions => switch (_dir) {
        _DirChoice.toKnown => [Direction.toKnown],
        _DirChoice.toTarget => [Direction.toTarget],
        _DirChoice.mixed => [Direction.toKnown, Direction.toTarget],
      };

  Future<List<SessionCard>> _buildQueue() async {
    final vocab = context.read<VocabRepository>();
    final srs = context.read<SrsRepository>();
    final settings = context.read<SettingsRepository>();
    final now = DateTime.now();
    final dirs = _directions;

    final words =
        vocab.words.where((w) => _levels.contains(w.level)).toList();
    final levelIds = words.map((w) => w.id).toSet();
    final due = (await srs.dueCards(dirs, now))
        .where((s) => levelIds.contains(s.wordId))
        .toList();
    final existing = (await srs.allStates())
        .map((s) => '${s.wordId}:${s.direction.code}')
        .toSet();
    final size = await settings.sessionSize();

    return SessionBuilder.build(
      words: words,
      directions: dirs,
      dueStates: due,
      existingKeys: existing,
      sessionSize: size,
    );
  }

  Future<void> _start() async {
    final queue = await _buildQueue();
    if (!mounted) return;
    if (queue.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(tr('No cards to practise with these settings.'))));
      return;
    }
    final vocab = context.read<VocabRepository>();
    final srs = context.read<SrsRepository>();
    final controller = StudyController.withRepo(
      queue: queue,
      lookup: (id) => vocab.byId(id)!,
      synonyms: vocab.targetSynonyms,
      isWord: vocab.knows,
      srs: srs,
    );
    await Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => StudyScreen(controller: controller)),
    );
    setState(() {}); // refresh counts after a session
  }

  @override
  Widget build(BuildContext context) {
    final title = Theme.of(context).textTheme.titleMedium;
    return AppShell(
      title: tr('Cards'),
      child: !_loaded
          ? const SizedBox.shrink()
          : ListView(
              padding: const EdgeInsets.all(20),
              children: [
                Text(tr('I answer in'), style: title),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 4,
                  children: [
                    for (final (dir, label) in [
                      (_DirChoice.toKnown, tr(Course.current.known.label)),
                      (_DirChoice.toTarget, tr(Course.current.target.label)),
                      (_DirChoice.mixed, tr('Both')),
                    ])
                      ChoiceChip(
                        label: Text(label),
                        selected: _dir == dir,
                        onSelected: (_) => _choose(() => _dir = dir),
                      ),
                  ],
                ),
                const SizedBox(height: 24),
                Text(tr('Level'), style: title),
                const SizedBox(height: 8),
                SegmentedButton<CefrLevel>(
                  multiSelectionEnabled: true,
                  segments: [
                    for (final level in CefrLevel.values)
                      ButtonSegment(value: level, label: Text(level.label)),
                  ],
                  selected: _levels,
                  onSelectionChanged: (s) => _choose(() => _levels
                    ..clear()
                    ..addAll(s)),
                ),
                const SizedBox(height: 24),
                _CountsRow(buildQueue: _buildQueue),
                const SizedBox(height: 12),
                FilledButton(onPressed: _start, child: Text(tr('Start'))),
              ],
            ),
    );
  }
}

/// Shows how many cards the current selection would produce.
class _CountsRow extends StatelessWidget {
  final Future<List<SessionCard>> Function() buildQueue;
  const _CountsRow({required this.buildQueue});

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<SessionCard>>(
      future: buildQueue(),
      builder: (context, snap) {
        final n = snap.data?.length ?? 0;
        return Text(tr('Cards in this session: {0}', [n]),
            style: Theme.of(context).textTheme.bodyLarge);
      },
    );
  }
}
