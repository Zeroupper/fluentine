import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../course.dart';
import '../data/answer_log.dart';
import '../data/srs_repository.dart';
import '../data/vocab_repository.dart';
import '../finish_exercise.dart';
import '../l10n/tr.dart';
import '../level_choice.dart';
import '../models/answer.dart';
import '../models/role_play.dart';
import '../models/vocab_word.dart';
import '../services/ai_service.dart';
import '../services/tts_service.dart';
import '../widgets/error_box.dart';
import '../widgets/feedback_card.dart';
import '../widgets/feedback_style.dart';
import '../widgets/progress_ring.dart';
import '../widgets/sentence_builder.dart';
import '../widgets/topic_and_level.dart';

/// Fewer missed words than this rarely share a scene.
const _minMissed = 3;

/// Pick a scene, then answer your partner by building each sentence from word
/// tiles. Nothing here changes the cards.
class RolePlayScreen extends StatefulWidget {
  const RolePlayScreen({super.key});

  @override
  State<RolePlayScreen> createState() => _RolePlayScreenState();
}

class _RolePlayScreenState extends State<RolePlayScreen> {
  late final TtsService _tts;

  List<VocabWord>? _missed; // null until loaded
  bool _loading = false;
  String? _error;

  RolePlay? _play; // null while choosing one
  int _turn = 0;
  List<String> _tiles = const [];
  List<int> _picked = const [];
  bool? _right; // null until checked
  final Set<int> _failed = {}; // turns not right first time
  bool _replay = false;

  @override
  void initState() {
    super.initState();
    _tts = context.read<TtsService>(); // cache; unsafe to read in dispose()
    _loadMissed();
  }

  @override
  void dispose() {
    _tts.stop();
    super.dispose();
  }

  Future<void> _loadMissed() async {
    final vocab = context.read<VocabRepository>();
    final ids = await context.read<SrsRepository>().missedWordIds(limit: 20);
    // The deck has some words twice, but the AI names words by their
    // text, so only the last missed one can stay.
    final byTarget = <String, VocabWord>{};
    for (final w in ids.map(vocab.byId).nonNulls) {
      byTarget.putIfAbsent(w.target, () => w);
    }
    if (mounted) setState(() => _missed = byTarget.values.toList());
  }

  Future<void> _create([RolePlayScene? scene]) async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final play = await context.read<AiService>().rolePlay(
            level: context.read<LevelChoice>().value.name,
            scene: scene,
            // A random part of them, so the next scene is not the same again.
            missed: scene == null
                ? ([..._missed!]..shuffle()).take(12).toList()
                : const [],
          );
      if (mounted) _start(play);
    } on AiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _start(RolePlay play) {
    _replay = identical(play, _play);
    _play = play;
    _failed.clear();
    _goTo(0);
  }

  void _goTo(int turn) {
    _tts.stop();
    setState(() {
      _turn = turn;
      _picked = const [];
      _right = null;
    });
    if (turn >= _play!.turns.length) {
      finishExercise(context);
      return;
    }
    final t = _play!.turns[turn];
    setState(() => _tiles = [...t.answer, ...t.wrong]..shuffle());
    _tts.speak(t.question);
  }

  void _check() {
    final turn = _play!.turns[_turn];
    final answer = turn.answer.join(' ');
    final built = _picked.map((i) => _tiles[i]).join(' ');
    final right = built.toLowerCase() == answer.toLowerCase();
    final firstTry = !_replay && !_failed.contains(_turn);
    setState(() {
      _right = right;
      if (!right) _failed.add(_turn);
    });
    if (right) _tts.speak(answer);
    context.read<AnswerLog>().add(Answer(
          skill: Skill.rolePlay,
          topic: sentenceTopic(answer),
          question: turn.meaning,
          given: built,
          correct: answer,
          right: right,
          firstTry: firstTry,
        ));
  }

  @override
  Widget build(BuildContext context) {
    final play = _play;
    return Scaffold(
      appBar: AppBar(title: Text(play?.title ?? tr('Role-play'))),
      body: SafeArea(
        child: play == null
            ? _setup()
            : _turn < play.turns.length
                ? _question(play)
                : _summary(play),
      ),
    );
  }

  Widget _setup() {
    final missed = _missed;
    final enough = missed != null && missed.length >= _minMissed;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        LevelPicker(enabled: !_loading),
        const SizedBox(height: 20),
        if (_loading) const LinearProgressIndicator(),
        if (_error case final error?) ErrorBox(error),
        Text(tr('Pick a scene'), style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 4),
        _sceneTile(
          icon: Icons.style,
          title: tr('From my missed words'),
          subtitle: enough
              ? missed.take(6).map((w) => w.target).join(', ')
              : tr('Opens once you have missed {0} words in Cards.', [_minMissed]),
          onTap: enough ? _create : null,
        ),
        for (final scene in RolePlayScene.values)
          _sceneTile(
            icon: scene.icon,
            title: scene.title,
            subtitle: scene.goal,
            onTap: () => _create(scene),
          ),
      ],
    );
  }

  Widget _sceneTile({
    required IconData icon,
    required String title,
    required String subtitle,
    required VoidCallback? onTap,
  }) {
    return Card(
      child: ListTile(
        enabled: onTap != null && !_loading,
        leading: Icon(icon, size: 32),
        title: Text(title),
        subtitle: Text(subtitle),
        trailing: const Icon(Icons.chevron_right),
        onTap: onTap,
      ),
    );
  }

  Widget _question(RolePlay play) {
    final t = play.turns[_turn];
    final text = Theme.of(context).textTheme;
    return Column(
      children: [
        LinearProgressIndicator(value: _turn / play.turns.length),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              if (t.word case final word?)
                Align(
                  alignment: Alignment.centerLeft,
                  child: ActionChip(
                    avatar: const Icon(Icons.volume_up),
                    label: Text(
                        tr('Missed word: {0} – {1}', [word.target, word.known.first])),
                    onPressed: () => _tts.speak(word.target),
                  ),
                ),
              const SizedBox(height: 8),
              Card(
                child: ListTile(
                  title: Text(t.question, style: text.titleLarge),
                  trailing: const Icon(Icons.volume_up),
                  onTap: () => _tts.speak(t.question),
                ),
              ),
              const SizedBox(height: 16),
              Text(tr('Answer in {0}:', [tr(Course.current.target.label)]), style: text.labelLarge),
              const SizedBox(height: 4),
              Text(t.meaning, style: text.titleMedium),
              const SizedBox(height: 12),
              SentenceBuilder(
                tiles: _tiles,
                picked: _picked,
                onChanged: _right == null
                    ? (picked) => setState(() => _picked = picked)
                    : null,
              ),
              const SizedBox(height: 16),
              _verdict(t),
            ],
          ),
        ),
      ],
    );
  }

  Widget _verdict(RolePlayTurn t) {
    final right = _right;
    if (right == null) {
      return FilledButton(
        onPressed: _picked.isEmpty ? null : _check,
        child: Text(tr('Check')),
      );
    }
    return FeedbackCard(
      kind: right ? FeedbackKind.correct : FeedbackKind.wrong,
      title: right ? tr('Correct!') : tr('Not quite'),
      button: right ? tr('Next') : tr('Try again'),
      onNext: right
          ? () => _goTo(_turn + 1)
          : () => setState(() {
                _picked = const [];
                _right = null;
              }),
      children: [
        Text(t.answer.join(' '),
            style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
      ],
    );
  }

  Widget _summary(RolePlay play) {
    final total = play.turns.length;
    final right = total - _failed.length;
    // A word is only ticked if every sentence with it was right first time.
    final words = <VocabWord, bool>{};
    for (final (i, t) in play.turns.indexed) {
      if (t.word case final w?) {
        words[w] = (words[w] ?? true) && !_failed.contains(i);
      }
    }
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Center(child: ProgressRing(right / total)),
        const SizedBox(height: 12),
        Text(tr('{0} of {1} right first time', [right, total]),
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 16),
        for (final MapEntry(key: w, value: ok) in words.entries)
          ListTile(
            leading: Icon(
              ok ? Icons.check : Icons.close,
              color: feedbackColors(
                      context, ok ? FeedbackKind.correct : FeedbackKind.wrong)
                  .fg,
            ),
            title: Text('${w.target} – ${w.known.first}'),
          ),
        const SizedBox(height: 16),
        FilledButton(
          onPressed: () => _start(play),
          child: Text(tr('Play again')),
        ),
        TextButton(
          onPressed: () => setState(() => _play = null),
          child: Text(tr('New role-play')),
        ),
      ],
    );
  }
}
