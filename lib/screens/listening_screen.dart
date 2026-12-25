import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../l10n/tr.dart';
import '../level_choice.dart';
import '../models/answer.dart';
import '../models/reading_exercise.dart';
import '../services/ai_service.dart';
import '../services/tts_service.dart';
import '../widgets/error_box.dart';
import '../widgets/question_set.dart';
import '../widgets/topic_and_level.dart';
import 'reading_screen.dart';

final _speeds = {0.30: tr('Slow'), 0.45: tr('Normal'), 0.60: tr('Fast')};

class ListeningScreen extends StatefulWidget {
  const ListeningScreen({super.key});

  @override
  State<ListeningScreen> createState() => _ListeningScreenState();
}

class _ListeningScreenState extends State<ListeningScreen> {
  late final TtsService _tts;
  String _topic = textTopics.first;
  bool _loading = false;
  String? _error;
  ReadingExercise? _result;
  bool _revealed = false;
  double _rate = 0.45;

  @override
  void initState() {
    super.initState();
    _tts = context.read<TtsService>(); // cache; unsafe to read in dispose()
  }

  @override
  void dispose() {
    _tts.stop();
    super.dispose();
  }

  Future<void> _generate() async {
    setState(() {
      _loading = true;
      _error = null;
      _revealed = false;
    });
    try {
      final r = await context.read<AiService>().generateReading(
          topic: _topic, level: context.read<LevelChoice>().value.name);
      if (!mounted) return;
      setState(() => _result = r);
      _play();
    } on AiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _play() => _tts.speak(_result!.text, rate: _rate);

  @override
  Widget build(BuildContext context) {
    final result = _result;
    return Scaffold(
      appBar: AppBar(title: Text(tr('Listening'))),
      // Not a ListView: that forgets the answers scrolled out of sight.
      body: SingleChildScrollView(
        key: ValueKey(result),
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: result == null ? _setup() : _listening(result),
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
          label: 'Start listening',
          busyLabel: 'Writing your text…',
          onPressed: _generate,
        ),
        if (_error case final error?) ...[
          const SizedBox(height: 16),
          ErrorBox(error),
        ],
      ];

  List<Widget> _listening(ReadingExercise r) {
    final text = Theme.of(context).textTheme;
    return [
      Text(tr('Listen, then answer the questions.'), style: text.bodyLarge),
      const SizedBox(height: 16),
      FilledButton.icon(
        onPressed: _play,
        icon: const Icon(Icons.volume_up),
        label: Text(tr('Listen again')),
      ),
      const SizedBox(height: 12),
      SegmentedButton<double>(
        showSelectedIcon: false,
        segments: [
          for (final MapEntry(key: rate, value: label) in _speeds.entries)
            ButtonSegment(value: rate, label: Text(label)),
        ],
        selected: {_rate},
        onSelectionChanged: (s) {
          setState(() => _rate = s.first);
          _play();
        },
      ),
      QuestionSet(skill: Skill.listening, questions: r.questions),
      const SizedBox(height: 24),
      if (!_revealed)
        OutlinedButton(
          onPressed: () => setState(() => _revealed = true),
          child: Text(tr('Show the text')),
        )
      else ...[
        Text(r.title, style: text.titleLarge),
        const SizedBox(height: 8),
        Text(r.text, style: const TextStyle(fontSize: 20, height: 1.6)),
        const SizedBox(height: 12),
        for (final g in r.glossary) Text('${g.target} – ${g.known}'),
      ],
      const SizedBox(height: 12),
      OutlinedButton(
        onPressed: () {
          _tts.stop();
          setState(() => _result = null);
        },
        child: Text(tr('New exercise')),
      ),
    ];
  }
}
