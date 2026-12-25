import 'package:flutter/foundation.dart';

import 'data/settings_repository.dart';
import 'models/vocab_word.dart';

/// The level the learner practises at, remembered across screens and restarts.
class LevelChoice extends ValueNotifier<CefrLevel> {
  LevelChoice(this._settings, super.initial);

  final SettingsRepository _settings;

  static Future<LevelChoice> load(SettingsRepository settings) async {
    final saved = await settings.get(SettingsRepository.keyLevel);
    return LevelChoice(
        settings, CefrLevel.values.asNameMap()[saved] ?? CefrLevel.a1);
  }

  Future<void> set(CefrLevel level) async {
    value = level;
    await _settings.set(SettingsRepository.keyLevel, level.name);
  }
}
