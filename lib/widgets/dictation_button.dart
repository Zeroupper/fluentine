import 'package:flutter/material.dart';
import 'package:speech_to_text/speech_recognition_result.dart';
import 'package:speech_to_text/speech_to_text.dart';

import '../l10n/tr.dart';

/// Mic button that dictates into [controller] in [localeId] (e.g. 'hu_HU').
///
/// Built once per card. With [autoListen] it starts listening by itself;
/// without it, or without speech recognition, [focusNode] is focused for typing.
/// Renders nothing when the device has no speech recognition.
///
/// The moment [recognize] finds the answer in what was heard, that answer goes
/// into the field and [onRecognized] runs. Anything else is only written down.
class DictationButton extends StatefulWidget {
  final TextEditingController controller;
  final FocusNode focusNode;
  final String localeId;
  final bool autoListen;
  final ValueChanged<bool> onAutoListenChanged;
  final String? Function(String heard) recognize;
  final VoidCallback onRecognized;

  const DictationButton({
    super.key,
    required this.controller,
    required this.focusNode,
    required this.localeId,
    required this.autoListen,
    required this.onAutoListenChanged,
    required this.recognize,
    required this.onRecognized,
  });

  @override
  State<DictationButton> createState() => DictationButtonState();
}

class DictationButtonState extends State<DictationButton> {
  static const _maxSilentRestarts = 5;
  static const _thinkingTime = Duration(seconds: 15);
  static const _pauseAfterSpeech = Duration(seconds: 2);

  final _stt = SpeechToText();
  bool _available = false;
  bool _listening = false;
  int _restartsLeft = 0;

  /// Bumped whenever a dictation is abandoned, so late results from it
  /// (the engine delivers its final transcript after stopping) are dropped.
  int _session = 0;

  @override
  void initState() {
    super.initState();
    widget.focusNode.addListener(_onFocusChange);
    _start();
  }

  @override
  void dispose() {
    widget.focusNode.removeListener(_onFocusChange);
    cancel();
    super.dispose();
  }

  Future<void> _start() async {
    final available = await _stt.initialize();
    if (!mounted) return;
    setState(() => _available = available);
    if (widget.focusNode.hasFocus) return;
    if (available && widget.autoListen) {
      await listen();
    } else {
      widget.focusNode.requestFocus();
    }
  }

  /// Typing takes over from dictation.
  void _onFocusChange() {
    if (widget.focusNode.hasFocus) cancel();
  }

  Future<void> listen() async {
    if (!_available) return;
    _restartsLeft = _maxSilentRestarts;
    await _listen();
  }

  /// Ends any dictation without letting its transcript reach the field.
  void cancel() {
    _session++;
    _restartsLeft = 0;
    _stt.cancel();
  }

  Future<void> _listen() async {
    // SpeechToText is a process-wide singleton that only takes listeners on
    // its first initialize(), so claim them each time we start listening.
    _stt
      ..statusListener = _onStatus
      ..errorListener = null; // every error also ends in a 'done' status
    final session = ++_session;
    // Clears the silence timer the plugin leaves behind when the engine, not
    // the app, ended the previous round.
    await _stt.cancel();
    if (session != _session) return;
    await _stt.listen(
      onResult: (r) => _onResult(r, session),
      listenOptions: SpeechListenOptions(
        localeId: widget.localeId,
        pauseFor: _thinkingTime,
      ),
    );
  }

  void _onStatus(String status) {
    if (!mounted) return;
    setState(() => _listening = status == 'listening');
    // The engine gives up after a few silent seconds; the learner may still
    // be thinking, so keep the mic open for a while.
    if (status == 'done' &&
        widget.controller.text.isEmpty &&
        _restartsLeft > 0) {
      _restartsLeft--;
      _listen();
    }
  }

  void _onResult(SpeechRecognitionResult r, int session) {
    if (session != _session || r.recognizedWords.isEmpty) return;
    // The engine's second guess may be the word that was really said.
    final answer = r.alternates
        .map((a) => widget.recognize(a.recognizedWords))
        .nonNulls
        .firstOrNull;
    final text = answer ?? r.recognizedWords;
    widget.controller.value = TextEditingValue(
      text: text,
      selection: TextSelection.collapsed(offset: text.length),
    );
    if (answer != null) {
      cancel();
      widget.onRecognized();
      return;
    }
    if (_stt.isListening) _stt.changePauseFor(_pauseAfterSpeech);
  }

  /// Stopping before saying anything turns the automatic mic off; stopping
  /// after speaking only ends this answer.
  Future<void> _toggle() async {
    if (_listening) {
      _restartsLeft = 0;
      if (widget.controller.text.isEmpty) widget.onAutoListenChanged(false);
      await _stt.stop();
    } else {
      widget.focusNode.unfocus();
      widget.onAutoListenChanged(true);
      await listen();
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!_available) return const SizedBox.shrink();
    final colors = Theme.of(context).colorScheme;
    return Column(
      children: [
        IconButton.filled(
          tooltip: _listening ? tr('Stop') : tr('Speak'),
          iconSize: 44,
          padding: const EdgeInsets.all(20),
          icon: Icon(_listening ? Icons.mic : Icons.mic_none),
          style: IconButton.styleFrom(
            backgroundColor:
                _listening ? colors.error : colors.primaryContainer,
            foregroundColor:
                _listening ? colors.onError : colors.onPrimaryContainer,
          ),
          onPressed: _toggle,
        ),
        const SizedBox(height: 8),
        Text(_listening ? tr('Listening… say it') : tr('Tap to say it')),
      ],
    );
  }
}
