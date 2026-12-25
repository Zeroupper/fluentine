import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../data/answer_log.dart';
import '../data/grammar_repository.dart';
import '../finish_exercise.dart';
import '../l10n/tr.dart';
import '../models/answer.dart';
import '../models/grammar_lesson.dart';
import '../models/task.dart';
import '../services/lesson_builder.dart';
import '../widgets/grammar_section_view.dart';
import '../widgets/progress_ring.dart';
import '../widgets/task_runner.dart';

const _roundSize = 10;

/// The rule, then rounds of [_roundSize] questions: failed ones first, then
/// new ones.
class GrammarLessonScreen extends StatefulWidget {
  final GrammarLessonMeta meta;
  const GrammarLessonScreen({super.key, required this.meta});

  @override
  State<GrammarLessonScreen> createState() => _GrammarLessonScreenState();
}

class _GrammarLessonScreenState extends State<GrammarLessonScreen> {
  late final Future<GrammarLesson> _lesson;
  List<Task>? _tasks; // null while reading the rule
  int? _right; // null until the round is done

  @override
  void initState() {
    super.initState();
    _lesson = context.read<GrammarRepository>().loadLesson(widget.meta.file);
  }

  void _practise(GrammarLesson lesson) {
    final failed = <String>{}, known = <String>{};
    for (final a in context.read<AnswerLog>().answers) {
      if (a.topic != grammarTopic(lesson.id)) continue;
      if (!a.right) {
        failed.add(a.item);
        known.remove(a.item);
      } else if (a.firstTry) {
        known.add(a.item);
        failed.remove(a.item);
      }
    }
    setState(() {
      _right = null;
      _tasks = grammarTasks(lesson,
          failed: failed, known: known, count: _roundSize);
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.meta.title)),
      body: SafeArea(
        child: FutureBuilder(
          future: _lesson,
          builder: (context, snap) {
            final lesson = snap.data;
            if (lesson == null) {
              return const Center(child: CircularProgressIndicator());
            }
            final tasks = _tasks;
            if (tasks == null) return _rule(lesson);
            if (_right case final right?) {
              return _summary(lesson, right, tasks.length);
            }
            return TaskRunner(
              key: ObjectKey(tasks),
              skill: Skill.grammar,
              tasks: tasks,
              onDone: (right) {
                setState(() => _right = right.length);
                finishExercise(context, grammarLesson: lesson.id);
              },
            );
          },
        ),
      ),
    );
  }

  Widget _rule(GrammarLesson lesson) => ListView(
        padding: const EdgeInsets.all(20),
        children: [
          for (final section in lesson.sections) GrammarSectionView(section),
          const SizedBox(height: 16),
          FilledButton(
            onPressed: () => _practise(lesson),
            child: Text(tr('Practise')),
          ),
        ],
      );

  Widget _summary(GrammarLesson lesson, int right, int total) => ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Center(child: ProgressRing(right / total)),
          const SizedBox(height: 16),
          Text(tr('{0} of {1} right first time', [right, total]),
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 24),
          FilledButton(
            onPressed: () => _practise(lesson),
            child: Text(tr('{0} more', [_roundSize])),
          ),
          const SizedBox(height: 12),
          OutlinedButton(
            onPressed: () => setState(() => _tasks = null),
            child: Text(tr('Read the rule again')),
          ),
        ],
      );
}
