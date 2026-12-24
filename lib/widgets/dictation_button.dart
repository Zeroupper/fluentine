import 'package:flutter/material.dart';
import 'package:speech_to_text/speech_recognition_error.dart';
import 'package:speech_to_text/speech_recognition_result.dart';
import 'package:speech_to_text/speech_to_text.dart';

/// Mic button that dictates into [controller] in [localeId] (e.g. 'hu_HU').
///
/// Built once per card. With [autoListen] it starts listening by itself;
/// without it, or without speech recognition, [focusNode] is focused for typing.
/// Renders nothing when the device has no speech recognition.
class DictationButton extends StatefulWidget {
  final TextEditingController controller;
  final FocusNode focusNode;
  final String localeId;
  final bool autoListen;
  final ValueChanged<bool> onAutoListenChanged;

  const DictationButton({
    super.key,
    required this.controller,
    required this.focusNode,
    required this.localeId,
    required this.autoListen,
    required this.onAutoListenChanged,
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
    _stt.cancel();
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
      ..errorListener = _onError;
    final session = ++_session;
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

  void _onError(SpeechRecognitionError e) {
    if (!mounted) return;
    setState(() => _listening = _stt.isListening);
    const silence = {'error_no_match', 'error_speech_timeout'};
    if (!silence.contains(e.errorMsg)) _restartsLeft = 0;
  }

  void _onResult(SpeechRecognitionResult r, int session) {
    if (!mounted || session != _session || r.recognizedWords.isEmpty) return;
    widget.controller.value = TextEditingValue(
      text: r.recognizedWords,
      selection: TextSelection.collapsed(offset: r.recognizedWords.length),
    );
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
    return Padding(
      padding: const EdgeInsets.only(left: 12),
      child: IconButton.filledTonal(
        tooltip: _listening ? 'Stop' : 'Dictate',
        icon: Icon(_listening ? Icons.mic : Icons.mic_none),
        style: _listening
            ? IconButton.styleFrom(
                backgroundColor: colors.error,
                foregroundColor: colors.onError,
              )
            : null,
        onPressed: _toggle,
      ),
    );
  }
}
