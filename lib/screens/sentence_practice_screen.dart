import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../course.dart';
import '../data/answer_log.dart';
import '../finish_exercise.dart';
import '../l10n/tr.dart';
import '../level_choice.dart';
import '../models/answer.dart';
import '../models/evaluation_result.dart';
import '../services/ai_service.dart';
import '../services/tts_service.dart';
import '../widgets/answer_card.dart';
import '../widgets/error_box.dart';
import '../widgets/progress_ring.dart';
import '../widgets/topic_and_level.dart';

const _topics = [
  'Travel', 'Food', 'Work', 'Family', 'Hobbies', 'Weather', 'City', //
];

class SentencePracticeScreen extends StatefulWidget {
  const SentencePracticeScreen({super.key});

  @override
  State<SentencePracticeScreen> createState() => _SentencePracticeScreenState();
}

class _SentencePracticeScreenState extends State<SentencePracticeScreen> {
  final _input = TextEditingController();
  String _topic = _topics.first;
  bool _loading = false;
  String? _prompt; // null while choosing what to write about
  String? _error;
  SentenceEvaluation? _result;
  List<Answer> _mistakes = const [];
  bool _tried = false; // this task was checked before

  String get _level => context.read<LevelChoice>().value.name;

  @override
  void dispose() {
    _input.dispose();
    super.dispose();
  }

  Future<void> _ask(Future<void> Function(AiService ai) call) async {
    setState(() {
      _loading = true;
      _error = null;
      _result = null;
    });
    try {
      await call(context.read<AiService>());
    } on AiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _newPrompt() => _ask((ai) async {
        final p = await ai.generateWritingPrompt(topic: _topic, level: _level);
        if (!mounted) return;
        _input.clear();
        _tried = false;
        setState(() => _prompt = p);
      });

  Future<void> _evaluate() async {
    final sentence = _input.text.trim();
    if (sentence.isEmpty) return;
    FocusScope.of(context).unfocus();
    await _ask((ai) async {
      final r = await ai.evaluateSentence(
          topic: _topic, level: _level, sentence: sentence, question: _prompt);
      if (mounted) _show(r, sentence);
    });
  }

  void _show(SentenceEvaluation r, String sentence) {
    Answer answer(String given, String correct, String note,
            {bool right = false, bool first = true}) =>
        Answer(
          skill: Skill.writing,
          topic: Skill.writing.name,
          question: _prompt!,
          given: given,
          correct: correct,
          note: note,
          right: right,
          firstTry: first && !_tried,
        );
    final mistakes = [
      // One text is one try, however many mistakes are in it.
      for (final (i, e) in r.errors.indexed)
        answer(e.original, e.corrected, e.explanation, first: i == 0),
      if (r.errors.isEmpty && !r.isCorrect)
        answer(sentence, r.corrected, r.explanation),
    ];
    final log = context.read<AnswerLog>();
    for (final a in mistakes.isEmpty
        ? [answer(sentence, r.corrected, '', right: true)]
        : mistakes) {
      log.add(a);
    }
    setState(() {
      _result = r;
      _mistakes = mistakes;
    });
    if (!_tried) finishExercise(context);
    _tried = true;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(tr('Writing'))),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          if (_prompt case final prompt?)
            ..._task(prompt)
          else ...[
            TopicAndLevel(
              topics: _topics,
              topic: _topic,
              onTopic: (t) => setState(() => _topic = t),
            ),
            BusyButton(
              busy: _loading,
              label: 'Get a task',
              busyLabel: 'Writing your task…',
              onPressed: _newPrompt,
            ),
          ],
          if (_error case final error?) ...[
            const SizedBox(height: 16),
            ErrorBox(error),
          ],
          if (_result case final result?) ..._feedback(result),
        ],
      ),
    );
  }

  List<Widget> _task(String prompt) => [
        Card(
          child: ListTile(
            title: Text(prompt, style: Theme.of(context).textTheme.titleLarge),
            trailing: const Icon(Icons.volume_up),
            onTap: () => context.read<TtsService>().speak(prompt),
          ),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: _input,
          minLines: 3,
          maxLines: 8,
          style: const TextStyle(fontSize: 20),
          decoration:
              InputDecoration(
              hintText: tr('Write your answer in {0}',
                  [tr(Course.current.target.label)])),
        ),
        const SizedBox(height: 12),
        BusyButton(
          busy: _loading,
          label: tr('Check my writing'),
          busyLabel: tr('Checking…'),
          onPressed: _evaluate,
        ),
      ];

  List<Widget> _feedback(SentenceEvaluation r) {
    final text = Theme.of(context).textTheme;
    return [
      const SizedBox(height: 24),
      Row(children: [
        ProgressRing(r.score / 100),
        const SizedBox(width: 16),
        Expanded(
          child: Text(r.isCorrect ? tr('Correct!') : tr('Needs work'),
              style: text.headlineSmall),
        ),
      ]),
      const SizedBox(height: 16),
      Card(
        child: ListTile(
          title: Text(r.corrected, style: text.titleMedium),
          subtitle: Text(tr('Corrected')),
          trailing: const Icon(Icons.volume_up),
          onTap: () => context.read<TtsService>().speak(r.corrected),
        ),
      ),
      for (final a in _mistakes) AnswerCard(a, note: a.note),
      if (r.explanation.isNotEmpty) ...[
        const SizedBox(height: 12),
        Text(r.explanation, style: text.bodyLarge),
      ],
      const SizedBox(height: 16),
      OutlinedButton(
        onPressed: () => setState(() {
          _prompt = null;
          _result = null;
          _input.clear();
        }),
        child: Text(tr('New task')),
      ),
    ];
  }
}
