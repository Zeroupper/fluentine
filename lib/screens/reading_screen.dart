import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../data/vocab_repository.dart';
import '../l10n/tr.dart';
import '../level_choice.dart';
import '../models/answer.dart';
import '../models/reading_exercise.dart';
import '../services/ai_service.dart';
import '../services/tts_service.dart';
import '../widgets/error_box.dart';
import '../widgets/question_set.dart';
import '../widgets/topic_and_level.dart';

const textTopics = [
  'Travel', 'Food', 'Work', 'Family', 'Hobbies', 'Nature', 'Sports', //
];

class ReadingScreen extends StatefulWidget {
  const ReadingScreen({super.key});

  @override
  State<ReadingScreen> createState() => _ReadingScreenState();
}

class _ReadingScreenState extends State<ReadingScreen> {
  late final TtsService _tts;
  String _topic = textTopics.first;
  bool _loading = false;
  String? _error;
  ReadingExercise? _result;

  final List<TapGestureRecognizer> _recognizers = [];

  @override
  void initState() {
    super.initState();
    _tts = context.read<TtsService>(); // cache; unsafe to read in dispose()
  }

  @override
  void dispose() {
    _tts.stop();
    for (final r in _recognizers) {
      r.dispose();
    }
    super.dispose();
  }

  Future<void> _generate() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final r = await context.read<AiService>().generateReading(
          topic: _topic, level: context.read<LevelChoice>().value.name);
      if (mounted) setState(() => _result = r);
    } on AiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _lookup(String rawWord) {
    final word = rawWord.replaceAll(RegExp(r'[^A-Za-zÀ-ÿ]'), '').toLowerCase();
    if (word.isEmpty) return;
    final meaning = _result!.glossary
            .where((g) => g.target.toLowerCase() == word)
            .firstOrNull
            ?.known ??
        context.read<VocabRepository>().byTarget(word)?.known.join(', ');
    final text = Theme.of(context).textTheme;
    showModalBottomSheet<void>(
      context: context,
      builder: (_) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(children: [
                Flexible(child: Text(word, style: text.headlineSmall)),
                IconButton(
                  tooltip: tr('Listen'),
                  icon: const Icon(Icons.volume_up),
                  onPressed: () => _tts.speak(word),
                ),
              ]),
              const SizedBox(height: 8),
              Text(meaning ?? tr('No match found'), style: text.titleLarge),
            ],
          ),
        ),
      ),
    );
  }

  List<InlineSpan> _buildSpans(String text) {
    for (final r in _recognizers) {
      r.dispose();
    }
    _recognizers.clear();
    return [
      for (final token in text.split(RegExp(r'\s+')))
        TextSpan(
          text: '$token ',
          recognizer: (_recognizers
                ..add(TapGestureRecognizer()..onTap = () => _lookup(token)))
              .last,
        ),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final result = _result;
    return Scaffold(
      appBar: AppBar(title: Text(tr('Reading'))),
      // Not a ListView: that forgets the answers scrolled out of sight.
      body: SingleChildScrollView(
        key: ValueKey(result),
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: result == null ? _setup() : _reading(result),
        ),
      ),
    );
  }

  List<Widget> _setup() => [
        TopicAndLevel(
          topics: textTopics,
          topic: _topic,
          onTopic: (t) => setState(() => _topic = t),
        ),
        BusyButton(
          busy: _loading,
          label: 'Get a text',
          busyLabel: 'Writing your text…',
          onPressed: _generate,
        ),
        if (_error case final error?) ...[
          const SizedBox(height: 16),
          ErrorBox(error),
        ],
      ];

  List<Widget> _reading(ReadingExercise r) => [
        Text(r.title, style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 8),
        Text(tr('Tap a word to see its translation.')),
        const SizedBox(height: 12),
        FilledButton.tonalIcon(
          onPressed: () => _tts.speak(r.text),
          icon: const Icon(Icons.volume_up),
          label: Text(tr('Read aloud')),
        ),
        const SizedBox(height: 16),
        Text.rich(
          TextSpan(
            style: const TextStyle(fontSize: 20, height: 1.6),
            children: _buildSpans(r.text),
          ),
        ),
        QuestionSet(skill: Skill.reading, questions: r.questions),
        const SizedBox(height: 24),
        OutlinedButton(
          onPressed: () => setState(() => _result = null),
          child: Text(tr('New text')),
        ),
      ];
}
