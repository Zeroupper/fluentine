import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import 'controllers/study_controller.dart';
import 'data/settings_repository.dart';
import 'data/srs_repository.dart';
import 'data/vocab_repository.dart';
import 'l10n/tr.dart';
import 'level_choice.dart';
import 'models/review_state.dart';
import 'models/vocab_word.dart';
import 'screens/study_screen.dart';
import 'services/session_builder.dart';

enum AnswerIn {
  toKnown([Direction.toKnown]),
  toTarget([Direction.toTarget]),
  mixed([Direction.toKnown, Direction.toTarget]);

  const AnswerIn(this.directions);
  final List<Direction> directions;
}

/// Which cards to practise, remembered between sessions.
class CardChoice {
  const CardChoice(this.answerIn, this.levels);

  final AnswerIn answerIn;
  final Set<CefrLevel> levels;

  static Future<CardChoice> load(BuildContext context) async {
    final settings = context.read<SettingsRepository>();
    final level = context.read<LevelChoice>().value;
    final answerIn = await settings.get(SettingsRepository.keyCardDirection);
    final levels = await settings.get(SettingsRepository.keyCardLevels);
    return CardChoice(
      AnswerIn.values.asNameMap()[answerIn] ?? AnswerIn.toKnown,
      levels?.split(',').map(CefrLevel.values.byName).toSet() ?? {level},
    );
  }

  Future<void> save(SettingsRepository settings) async {
    await settings.set(SettingsRepository.keyCardDirection, answerIn.name);
    await settings.set(SettingsRepository.keyCardLevels,
        levels.map((l) => l.name).join(','));
  }

  Future<List<SessionCard>> queue(BuildContext context) async {
    final vocab = context.read<VocabRepository>();
    final srs = context.read<SrsRepository>();
    final settings = context.read<SettingsRepository>();
    final words = vocab.words.where((w) => levels.contains(w.level)).toList();
    final ids = words.map((w) => w.id).toSet();
    final due = await srs.dueCards(answerIn.directions, DateTime.now());
    return SessionBuilder.build(
      words: words,
      directions: answerIn.directions,
      dueStates: due.where((s) => ids.contains(s.wordId)).toList(),
      existingKeys: {
        for (final s in await srs.allStates()) '${s.wordId}:${s.direction.code}',
      },
      sessionSize: await settings.sessionSize(),
    );
  }

  /// Runs a session and completes when the learner is back.
  Future<void> start(BuildContext context) async {
    final cards = await queue(context);
    if (!context.mounted) return;
    if (cards.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(tr('No cards to practise with these settings.'))));
      return;
    }
    final vocab = context.read<VocabRepository>();
    final controller = StudyController.withRepo(
      queue: cards,
      lookup: (id) => vocab.byId(id)!,
      synonyms: vocab.targetSynonyms,
      isWord: vocab.knows,
      srs: context.read<SrsRepository>(),
    );
    await Navigator.of(context).push(
        MaterialPageRoute(builder: (_) => StudyScreen(controller: controller)));
  }
}
