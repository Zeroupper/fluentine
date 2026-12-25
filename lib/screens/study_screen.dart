import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../controllers/dashboard_controller.dart';
import '../controllers/study_controller.dart';
import '../data/answer_log.dart';
import '../data/srs_repository.dart';
import '../finish_exercise.dart';
import '../l10n/tr.dart';
import '../models/answer.dart';
import '../services/tts_service.dart';
import '../widgets/answer_feedback_banner.dart';
import '../widgets/study_summary.dart';
import '../widgets/word_question.dart';

class StudyScreen extends StatefulWidget {
  final StudyController controller;
  const StudyScreen({super.key, required this.controller});

  @override
  State<StudyScreen> createState() => _StudyScreenState();
}

class _StudyScreenState extends State<StudyScreen> {
  int _asked = 0; // a missed card may come straight back

  late final DashboardStats? _statsBefore;
  Map<String, int>? _missCounts; // null until the session is wrapped up

  StudyController get c => widget.controller;
  late final TtsService _tts = context.read();

  @override
  void initState() {
    super.initState();
    c.addListener(_onChange);
    _statsBefore = context.read<StatsStore>().stats;
  }

  @override
  void dispose() {
    c.removeListener(_onChange);
    super.dispose();
  }

  void _onChange() => setState(() {});

  Future<void> _submit(String input) async {
    if (c.phase != StudyPhase.prompting) return;
    final prompt = c.prompt!;
    final topic = wordTopic(c.cardKey);
    final log = context.read<AnswerLog>();
    await c.check(input);
    final right = c.phase != StudyPhase.wrong;
    if (right && mounted) _tts.praise();
    await log.add(Answer(
      skill: Skill.words,
      topic: topic,
      question: prompt.promptText,
      given: input.trim(),
      correct: prompt.answerText,
      right: right,
      firstTry: c.wasFirstTry,
    ));
  }

  Future<void> _proceed() async {
    unawaited(_tts.stop()); // the next card's mic must not hear it
    _asked++;
    await c.proceed();
    if (!mounted || !c.isFinished) return;
    final missCounts = context.read<SrsRepository>().missCounts();
    await finishExercise(context);
    final counts = await missCounts;
    if (mounted) setState(() => _missCounts = counts);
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
          title: c.isFinished
              ? Text(tr('Done!'))
              : LinearProgressIndicator(value: c.progress),
          titleSpacing: 16,
        ),
        body: c.isFinished ? _summary() : _card(),
      ),
    );
  }

  Widget _card() {
    final p = c.prompt!;
    return SingleChildScrollView(
      key: ValueKey(_asked),
      padding: const EdgeInsets.all(20),
      child: WordQuestion(
        prompt: p,
        onSubmit: _submit,
        feedback: c.phase == StudyPhase.prompting
            ? null
            : AnswerFeedbackBanner(
                phase: c.phase,
                prompt: p,
                userAnswer: c.lastInput,
                onSpeak: _tts.speak,
                onProceed: _proceed,
              ),
      ),
    );
  }

  Widget _summary() {
    final before = _statsBefore;
    final now = context.watch<StatsStore>().stats;
    final known = before != null && now != null;
    return StudySummary(
      totalCards: c.totalCards,
      missed: c.missed,
      missCounts: _missCounts ?? const {},
      learned: known ? now.learnedWords - before.learnedWords : 0,
      mastered: known ? now.masteredWords - before.masteredWords : 0,
      stillDue: now?.dueCount ?? 0,
      onSpeak: _tts.speak,
      // Not before the wrap-up, which may still open the streak screen.
      onPractise: _missCounts == null ? null : _practise,
      onBack: () => Navigator.of(context).pop(),
    );
  }

  void _practise() {
    final practice = c.practiceMissed();
    Navigator.of(context).pushReplacement(MaterialPageRoute(
        builder: (_) => StudyScreen(controller: practice)));
  }

  void _confirmQuit() async {
    final quit = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(tr('Leave practice?')),
        content: Text(tr('This session will end.')),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: Text(tr('Cancel'))),
          TextButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: Text(tr('Leave'))),
        ],
      ),
    );
    if (quit == true && mounted) Navigator.of(context).pop();
  }
}
