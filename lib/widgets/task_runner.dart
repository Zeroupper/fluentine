import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../controllers/study_controller.dart';
import '../course.dart';
import '../data/answer_log.dart';
import '../data/vocab_repository.dart';
import '../l10n/tr.dart';
import '../models/answer.dart';
import '../models/task.dart';
import '../services/answer_checker.dart';
import '../services/tts_service.dart';
import 'answer_feedback_banner.dart';
import 'choice_question.dart';
import 'feedback_card.dart';
import 'feedback_style.dart';
import 'sentence_builder.dart';
import 'word_question.dart';

/// Asks [tasks] one at a time and logs every answer. A task that goes wrong
/// comes back once at the end. [onDone] gets the ones right first time.
class TaskRunner extends StatefulWidget {
  final Skill skill;
  final List<Task> tasks;
  final ValueChanged<Set<Task>> onDone;

  const TaskRunner({
    super.key,
    required this.skill,
    required this.tasks,
    required this.onDone,
  });

  @override
  State<TaskRunner> createState() => _TaskRunnerState();
}

class _TaskRunnerState extends State<TaskRunner> {
  late final _queue = [...widget.tasks];
  late final TtsService _tts;
  final _right = <Task>{};
  int _index = 0;

  // The current answer; which one is used depends on the kind of task.
  int? _chosen;
  String _typed = '';
  Grade? _grade; // null until answered
  List<String> _tiles = const [];
  List<int> _picked = const [];

  Task get _task => _queue[_index];
  bool get _isRepeat => _index >= widget.tasks.length;

  @override
  void initState() {
    super.initState();
    _tts = context.read<TtsService>(); // cache; unsafe to read in dispose()
    _prepare();
  }

  @override
  void dispose() {
    _tts.stop();
    super.dispose();
  }

  void _prepare() {
    _chosen = null;
    _typed = '';
    _grade = null;
    _picked = const [];
    if (_task case BuildTask(:final sentence, :final meaning)) {
      _tiles = sentenceTiles(sentence)..shuffle();
      if (meaning.isEmpty) _tts.speak(sentence);
    }
  }

  void _answered(Grade grade,
      {required String question,
      required String given,
      required String correct,
      String note = ''}) {
    if (_grade != null) return;
    final right = grade != Grade.wrong;
    setState(() => _grade = grade);
    if (right) {
      if (!_isRepeat) _right.add(_task);
      _task is BuildTask ? _tts.speak(correct) : _tts.praise();
    } else if (!_isRepeat) {
      _queue.add(_task);
    }
    context.read<AnswerLog>().add(Answer(
          skill: widget.skill,
          topic: _task.topic,
          item: _task.item,
          question: question,
          given: given,
          correct: correct,
          note: note,
          right: right,
          firstTry: !_isRepeat,
        ));
  }

  void _next() {
    if (_grade == null) return;
    _tts.stop();
    if (_index + 1 >= _queue.length) return widget.onDone(_right);
    setState(() {
      _index++;
      _prepare();
    });
  }

  @override
  Widget build(BuildContext context) {
    final done = _index + (_grade == null ? 0 : 1);
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
          child: Row(children: [
            Expanded(
                child: LinearProgressIndicator(value: done / _queue.length)),
            const SizedBox(width: 12),
            Text('${_index + 1} / ${_queue.length}'),
          ]),
        ),
        Expanded(
          child: SingleChildScrollView(
            key: ValueKey(_index),
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (_isRepeat) ...[
                  Text(tr('Once more'),
                      style: Theme.of(context).textTheme.labelLarge),
                  const SizedBox(height: 8),
                ],
                switch (_task) {
                  final ChoiceTask t => _choice(t),
                  final WordTask t => _word(t),
                  final BuildTask t => _build(t),
                },
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _choice(ChoiceTask t) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          ChoiceQuestion(
            question: t.question,
            options: t.options,
            correctIndex: t.correctIndex,
            chosen: _chosen,
            onChosen: (i) {
              _chosen = i;
              _answered(
                i == t.correctIndex ? Grade.correct : Grade.wrong,
                question: t.question,
                given: t.options[i],
                correct: t.options[t.correctIndex],
                note: t.explanation,
              );
            },
          ),
          if (_grade != null) _feedback([Text(t.explanation)]),
        ],
      );

  Widget _word(WordTask t) => WordQuestion(
        prompt: t.prompt,
        onSubmit: (input) {
          _typed = input;
          _answered(
            AnswerChecker.check(input, t.prompt.accepted,
                language: t.prompt.answerLanguage,
                isWord: context.read<VocabRepository>().knows),
            question: t.prompt.promptText,
            given: input.trim(),
            correct: t.prompt.answerText,
          );
        },
        feedback: switch (_grade) {
          null => null,
          final grade => AnswerFeedbackBanner(
              phase: switch (grade) {
                Grade.correct => StudyPhase.correct,
                Grade.almost => StudyPhase.almost,
                Grade.wrong => StudyPhase.wrong,
              },
              prompt: t.prompt,
              userAnswer: _typed,
              onSpeak: _tts.speak,
              onProceed: _next,
            ),
        },
      );

  Widget _build(BuildTask t) {
    final text = Theme.of(context).textTheme;
    final byEar = t.meaning.isEmpty;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
            byEar
                ? tr('Listen, then build the sentence')
                : tr('Say this in {0}', [tr(Course.current.target.label)]),
            style: text.bodyLarge),
        const SizedBox(height: 12),
        if (byEar)
          FilledButton.tonalIcon(
            onPressed: () => _tts.speak(t.sentence),
            icon: const Icon(Icons.volume_up),
            label: Text(tr('Listen again')),
          )
        else
          Text(t.meaning, style: text.titleLarge),
        const SizedBox(height: 16),
        SentenceBuilder(
          tiles: _tiles,
          picked: _picked,
          onChanged: _grade == null
              ? (picked) => setState(() => _picked = picked)
              : null,
        ),
        const SizedBox(height: 16),
        if (_grade == null)
          FilledButton(
            onPressed: _picked.isEmpty
                ? null
                : () {
                    final built = _picked.map((i) => _tiles[i]).join(' ');
                    final target = sentenceTiles(t.sentence).join(' ');
                    _answered(
                      built.toLowerCase() == target.toLowerCase()
                          ? Grade.correct
                          : Grade.wrong,
                      question: byEar ? tr('Listen and build') : t.meaning,
                      given: built,
                      correct: t.sentence,
                    );
                  },
            child: Text(tr('Check')),
          )
        else
          _feedback([
            Text(t.sentence,
                style:
                    const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
          ]),
      ],
    );
  }

  Widget _feedback(List<Widget> children) {
    final right = _grade == Grade.correct;
    return FeedbackCard(
      kind: right ? FeedbackKind.correct : FeedbackKind.wrong,
      title: right ? tr('Correct!') : tr('Not quite'),
      button: tr('Next'),
      onNext: _next,
      children: children,
    );
  }
}
