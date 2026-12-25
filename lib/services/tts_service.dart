import 'dart:math';

import 'package:flutter_tts/flutter_tts.dart';

import '../course.dart';
import '../l10n/tr.dart';

/// Speaks the language being learnt via the platform TTS engine (Google TTS on Android).
/// Free, offline, no API key. Graceful no-op if the engine/voice is missing.
class TtsService {
  final FlutterTts _tts = FlutterTts();
  final Random _rng = Random();
  bool _ready = false;

  static const _praises = [
    'Nice job!',
    'Well done!',
    'Amazing!',
    'Great work!',
    'Perfect!',
    'Excellent!',
    'You nailed it!',
    'Fantastic!',
    'Awesome!',
    'Brilliant!',
  ];

  /// Speaks a short, upbeat praise phrase (for correct answers).
  Future<void> praise() =>
      speak(tr(_praises[_rng.nextInt(_praises.length)]), rate: 0.5);

  Future<void> _ensure() async {
    if (_ready) return;
    await _tts
        .setLanguage(Course.current.target.locale.replaceFirst('_', '-'));
    _ready = true;
  }

  /// Stops any current utterance, then speaks [text]. [rate] is the speed
  /// (0.0–1.0; the default is clear for learners). Silently ignores
  /// errors (e.g. no TTS engine installed) so the UI never breaks.
  /// [onDone] runs once [text] was spoken to the end or could not be spoken at
  /// all, not when it is stopped.
  Future<void> speak(String text, {double rate = 0.45, void Function()? onDone}) async {
    if (text.trim().isEmpty) return;
    try {
      await _ensure();
      await _tts.setSpeechRate(rate);
      await _tts.stop();
      _tts.setCompletionHandler(onDone ?? () {});
      await _tts.speak(text);
    } catch (_) {
      // Missing engine/voice shouldn't crash the app or keep callers waiting.
      onDone?.call();
    }
  }

  Future<void> stop() async {
    try {
      await _tts.stop();
    } catch (_) {}
  }
}
