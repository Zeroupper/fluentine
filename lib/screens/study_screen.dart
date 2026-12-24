import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../controllers/dashboard_controller.dart';
import '../controllers/study_controller.dart';
import '../data/settings_repository.dart';
import '../models/review_state.dart';
import '../services/notifications.dart';
import '../services/tts_service.dart';
import 'streak_celebration_screen.dart';
import '../widgets/answer_feedback_banner.dart';
import '../widgets/dictation_button.dart';

class StudyScreen extends StatefulWidget {
  final StudyController controller;
  const StudyScreen({super.key, required this.controller});

  @override
  State<StudyScreen> createState() => _StudyScreenState();
}

class _StudyScreenState extends State<StudyScreen> {
  final _input = TextEditingController();
  final _focus = FocusNode();
  final _mic = GlobalKey<DictationButtonState>();
  bool _micMode = true;

  StudyController get c => widget.controller;
  TtsService get _tts => context.read<TtsService>();

  @override
  void initState() {
    super.initState();
    c.addListener(_onChange);
  }

  @override
  void dispose() {
    c.removeListener(_onChange);
    _input.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _onChange() => setState(() {});

  /// Mutes the mic while the word is spoken, so it doesn't hear the app.
  void _speakPrompt(String text) {
    _mic.currentState?.cancel();
    _tts.speak(text, onDone: () {
      if (mounted && _micMode && !_focus.hasFocus && _input.text.isEmpty) {
        _mic.currentState?.listen();
      }
    });
  }

  Future<void> _submit() async {
    if (_input.text.trim().isEmpty || c.phase != StudyPhase.prompting) return;
    _focus.unfocus(); // hide the keyboard to reveal the result banner
    await c.check(_input.text);
    if (c.phase == StudyPhase.correct || c.phase == StudyPhase.almost) {
      _tts.praise();
    }
  }

  Future<void> _proceed() async {
    _input.clear();
    unawaited(_tts.stop()); // the next card's mic must not hear it
    await c.proceed();
    if (!mounted) return;
    if (c.isFinished) {
      // The session counts towards the streak only now that it is complete.
      await context.read<SettingsRepository>().markSessionDone();
      unawaited(scheduleDailyStreakReminder(lastActivity: DateTime.now()));
      if (!mounted) return;
      await context.read<StatsStore>().refresh();
      if (mounted) await maybeCelebrateStreak(context);
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: c.isFinished,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _confirmQuit();
      },
      child: Scaffold(
        appBar: AppBar(
          title: LinearProgressIndicator(value: c.progress),
          titleSpacing: 16,
        ),
        body: c.isFinished ? _summary() : _card(),
      ),
    );
  }

  Widget _card() {
    final p = c.prompt!;
    final checked = c.phase != StudyPhase.prompting;
    return Column(
      children: [
        Expanded(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const SizedBox(height: 24),
                Center(
                  child: Chip(
                    label: Text(p.direction == Direction.enToHu
                        ? 'English → Hungarian'
                        : 'Hungarian → English'),
                  ),
                ),
                const SizedBox(height: 24),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Flexible(
                      child: Text(
                        p.promptText,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                            fontSize: 34, fontWeight: FontWeight.bold),
                      ),
                    ),
                    // TTS only speaks English; hide on the Hungarian prompt side.
                    if (p.direction == Direction.enToHu)
                      IconButton(
                        icon: const Icon(Icons.volume_up),
                        onPressed: () => _speakPrompt(p.englishText),
                      ),
                  ],
                ),
                if (p.word.pos.isNotEmpty)
                  Center(
                    child: Text(p.word.pos,
                        style: TextStyle(color: Colors.grey.shade600)),
                  ),
                const SizedBox(height: 32),
                TextField(
                  controller: _input,
                  focusNode: _focus,
                  enabled: !checked,
                  textInputAction: TextInputAction.done,
                  onSubmitted: (_) => _submit(),
                  decoration: InputDecoration(
                    border: const OutlineInputBorder(),
                    hintText: p.direction == Direction.enToHu
                        ? 'Type in Hungarian'
                        : 'Type in English',
                  ),
                ),
              ],
            ),
          ),
        ),
        if (checked)
          AnswerFeedbackBanner(
            phase: c.phase,
            prompt: p,
            userAnswer: c.lastInput,
            onSpeak: _tts.speak,
            onProceed: _proceed,
          )
        else
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                Expanded(
                  child: FilledButton(
                    onPressed: _submit,
                    child: const Text('Check'),
                  ),
                ),
                DictationButton(
                  key: _mic,
                  controller: _input,
                  focusNode: _focus,
                  localeId: p.targetIsHu ? 'hu_HU' : 'en_US',
                  autoListen: _micMode,
                  onAutoListenChanged: (on) => _micMode = on,
                ),
              ],
            ),
          ),
      ],
    );
  }

  Widget _summary() {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.emoji_events, size: 72, color: Colors.amber),
          const SizedBox(height: 16),
          Text('Done!', style: Theme.of(context).textTheme.headlineMedium),
          const SizedBox(height: 8),
          Text('Correct: ${c.correctCount}   Wrong: ${c.wrongCount}'),
          const SizedBox(height: 24),
          FilledButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('Back'),
          ),
        ],
      ),
    );
  }

  void _confirmQuit() async {
    final quit = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Leave practice?'),
        content: const Text('This session will end.'),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Cancel')),
          TextButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Leave')),
        ],
      ),
    );
    if (quit == true && mounted) Navigator.of(context).pop();
  }
}
