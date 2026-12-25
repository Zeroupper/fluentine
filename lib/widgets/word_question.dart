import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../controllers/study_controller.dart';
import '../l10n/tr.dart';
import '../models/review_state.dart';
import '../services/tts_service.dart';
import 'dictation_button.dart';

/// Asks for one word, typed or spoken. A right word is submitted the moment it
/// is heard; a wrong one waits for the learner. Needs a new key per word.
class WordQuestion extends StatefulWidget {
  final StudyPrompt prompt;

  /// Empty when the learner does not know the word.
  final ValueChanged<String> onSubmit;

  /// Takes the place of the input once answered.
  final Widget? feedback;

  const WordQuestion({
    super.key,
    required this.prompt,
    required this.onSubmit,
    this.feedback,
  });

  @override
  State<WordQuestion> createState() => _WordQuestionState();
}

class _WordQuestionState extends State<WordQuestion> {
  /// Whether the last word was spoken, so the next one starts the same way.
  static bool _micMode = true;

  final _input = TextEditingController();
  final _focus = FocusNode();
  final _mic = GlobalKey<DictationButtonState>();

  StudyPrompt get p => widget.prompt;

  @override
  void dispose() {
    _input.dispose();
    _focus.dispose();
    super.dispose();
  }

  /// Mutes the mic while the word is spoken, so it doesn't hear the app.
  void _speakPrompt() {
    _mic.currentState?.cancel();
    context.read<TtsService>().speak(p.targetText, onDone: () {
      if (mounted && _micMode && !_focus.hasFocus && _input.text.isEmpty) {
        _mic.currentState?.listen();
      }
    });
  }

  void _submit() {
    _focus.unfocus(); // hide the keyboard to reveal the feedback
    widget.onSubmit(_input.text);
  }

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final language = tr(p.answerLanguage.label);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(tr('What is this in {0}?', [language]),
            textAlign: TextAlign.center, style: text.bodyLarge),
        const SizedBox(height: 16),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Flexible(
              child: Text(p.promptText,
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                      fontSize: 40, height: 1.2, fontWeight: FontWeight.w800)),
            ),
            // Only the language being learnt is spoken.
            if (p.direction == Direction.toKnown)
              IconButton(
                tooltip: tr('Listen'),
                iconSize: 32,
                icon: const Icon(Icons.volume_up),
                onPressed: _speakPrompt,
              ),
          ],
        ),
        if (p.word.pos.isNotEmpty)
          Text(tr(p.word.pos), textAlign: TextAlign.center, style: text.bodySmall),
        const SizedBox(height: 24),
        if (widget.feedback case final feedback?)
          feedback
        else ...[
          TextField(
            controller: _input,
            focusNode: _focus,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 24),
            autocorrect: false,
            enableSuggestions: false,
            // Keeps the button below the field above the keyboard too.
            scrollPadding: const EdgeInsets.only(bottom: 140),
            textInputAction: TextInputAction.done,
            onSubmitted: (text) {
              if (text.trim().isNotEmpty) _submit();
            },
            decoration: InputDecoration(hintText: tr('Type in {0}', [language])),
          ),
          const SizedBox(height: 12),
          ValueListenableBuilder(
            valueListenable: _input,
            builder: (_, input, _) => input.text.trim().isEmpty
                ? OutlinedButton(
                    onPressed: _submit, child: Text(tr("I don't know")))
                : FilledButton(onPressed: _submit, child: Text(tr('Check'))),
          ),
          const SizedBox(height: 24),
          DictationButton(
            key: _mic,
            controller: _input,
            focusNode: _focus,
            localeId: p.answerLanguage.locale,
            autoListen: _micMode,
            onAutoListenChanged: (on) => _micMode = on,
            recognize: p.recognize,
            onRecognized: _submit,
          ),
        ],
      ],
    );
  }
}
