import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../data/settings_repository.dart';
import '../finish_exercise.dart';
import '../l10n/tr.dart';
import '../models/answer.dart';
import '../models/task.dart';
import '../services/ai_service.dart';
import '../services/lesson_builder.dart';
import '../widgets/answer_card.dart';
import '../widgets/error_box.dart';
import '../widgets/grammar_section_view.dart';
import '../widgets/progress_ring.dart';
import '../widgets/task_runner.dart';

/// The personal lesson: what it is about, then each part explained and
/// practised, then what still needs work.
class LessonScreen extends StatefulWidget {
  final List<LessonPart> parts;
  const LessonScreen({super.key, required this.parts});

  @override
  State<LessonScreen> createState() => _LessonScreenState();
}

class _LessonScreenState extends State<LessonScreen> {
  int _part = -1; // -1 is the introduction, past the end the summary
  bool _practising = false;
  final _tasks = <LessonPart, List<Task>>{};
  final _right = <Task>{};
  Future<PatternLesson>? _pattern;

  LessonPart get _current => widget.parts[_part];

  void _start() {
    // Written while the learner is busy with the first parts.
    for (final part in widget.parts.where((p) => p.tasks.isEmpty)) {
      _writePattern(part);
    }
    setState(() => _part = 0);
  }

  void _writePattern(LessonPart part) {
    _pattern = context
        .read<AiService>()
        .patternLesson([for (final p in part.points) p.miss]);
    _pattern!.ignore(); // shown when the learner gets there
  }

  void _practise(List<Task> tasks) => setState(() {
        _tasks[_current] = tasks;
        _practising = true;
      });

  void _partDone(Set<Task> right) {
    // Mostly wrong means the pattern is still there for the next lesson.
    if (_current.tasks.isEmpty &&
        right.length * 2 >= _tasks[_current]!.length) {
      context.read<SettingsRepository>().setSentencesFixed();
    }
    _right.addAll(right);
    _nextPart();
  }

  void _nextPart() {
    setState(() {
      _part++;
      _practising = false;
    });
    if (_part == widget.parts.length && _tasks.isNotEmpty) {
      finishExercise(context);
    }
  }

  @override
  Widget build(BuildContext context) {
    final done = _part == widget.parts.length;
    return Scaffold(
      appBar: AppBar(title: Text(done ? tr('Well done!') : tr('Your lesson'))),
      body: SafeArea(
        child: switch (_part) {
          -1 => _intro(),
          _ when done => _summary(),
          _ when _practising => TaskRunner(
              key: ValueKey(_part),
              skill: Skill.lesson,
              tasks: _tasks[_current]!,
              onDone: _partDone,
            ),
          _ => _opening(_current),
        },
      ),
    );
  }

  Widget _intro() {
    final text = Theme.of(context).textTheme;
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(tr('Made from your own mistakes'), style: text.headlineSmall),
        const SizedBox(height: 8),
        Text(
            tr('It picks what keeps going wrong, and what you knew before and '
            'then forgot.'),
            style: text.bodyLarge),
        const SizedBox(height: 20),
        FilledButton(onPressed: _start, child: Text(tr('Start'))),
        const SizedBox(height: 12),
        for (final part in widget.parts)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  CircleAvatar(radius: 24, child: Icon(part.icon)),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(part.title, style: text.titleMedium),
                        const SizedBox(height: 4),
                        Text(part.about),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }

  Widget _opening(LessonPart part) {
    final text = Theme.of(context).textTheme;
    return ListView(
      key: ValueKey(_part),
      padding: const EdgeInsets.all(20),
      children: [
        Text(tr('Part {0} of {1}', [_part + 1, widget.parts.length]),
            style: text.bodySmall),
        Text(part.title, style: text.headlineSmall),
        const SizedBox(height: 8),
        if (part.tasks.isEmpty)
          _patternOpening(part)
        else ...[
          Text(part.about, style: text.bodyLarge),
          const SizedBox(height: 12),
          for (final rule in part.rules) GrammarSectionView(rule),
          if (part.rules.isNotEmpty) ...[
            const SizedBox(height: 12),
            Text(tr('What went wrong'), style: text.titleMedium),
          ],
          for (final p in part.points) AnswerCard(p.miss, note: p.reason),
          const SizedBox(height: 16),
          FilledButton(
            onPressed: () => _practise(part.tasks),
            child: Text(tr('Practise')),
          ),
        ],
      ],
    );
  }

  Widget _patternOpening(LessonPart part) {
    final text = Theme.of(context).textTheme;
    return FutureBuilder(
      future: _pattern,
      builder: (context, snap) {
        if (snap.connectionState != ConnectionState.done) {
          return Padding(
            padding: EdgeInsets.all(40),
            child: Column(children: [
              CircularProgressIndicator(),
              SizedBox(height: 20),
              Text(tr('Looking for the pattern in your mistakes…'),
                  textAlign: TextAlign.center),
            ]),
          );
        }
        if (snap.error case final error?) {
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              ErrorBox(error is AiException
                  ? error.message
                  : tr('Something went wrong, try again.')),
              const SizedBox(height: 16),
              FilledButton(
                onPressed: () => setState(() => _writePattern(part)),
                child: Text(tr('Try again')),
              ),
              TextButton(
                onPressed: _nextPart,
                child: Text(tr('Skip this part')),
              ),
            ],
          );
        }
        final lesson = snap.data!;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(lesson.title, style: text.titleLarge),
                    const SizedBox(height: 8),
                    Text(lesson.about, style: text.bodyLarge),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 12),
            Text(tr('What went wrong'), style: text.titleMedium),
            for (final i in lesson.examples)
              AnswerCard(part.points[i].miss, note: part.points[i].reason),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: () => _practise(lesson.tasks),
              child: Text(tr('Practise')),
            ),
          ],
        );
      },
    );
  }

  Widget _summary() {
    final text = Theme.of(context).textTheme;
    final total = _tasks.values.fold(0, (sum, tasks) => sum + tasks.length);
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Center(child: ProgressRing(total == 0 ? 0 : _right.length / total)),
        const SizedBox(height: 16),
        Text(tr('{0} of {1} right first time', [_right.length, total]),
            textAlign: TextAlign.center, style: text.headlineSmall),
        const SizedBox(height: 8),
        Text(
            _right.length == total
                ? tr('These are done. They only come back if they go wrong again.')
                : tr('What you missed comes back in your next lesson.'),
            textAlign: TextAlign.center,
            style: text.bodyLarge),
        const SizedBox(height: 20),
        for (final MapEntry(key: part, value: tasks) in _tasks.entries)
          Card(
            child: ListTile(
              leading: Icon(part.icon, size: 32),
              title: Text(part.title),
              trailing: Text(
                  '${tasks.where(_right.contains).length} / ${tasks.length}',
                  style: text.titleMedium),
            ),
          ),
        const SizedBox(height: 16),
        FilledButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(tr('Finish')),
        ),
      ],
    );
  }
}
