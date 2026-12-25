import '../controllers/study_controller.dart';
import 'answer.dart';

/// One question of a practice round. [topic] and [item] say what a wrong
/// answer is logged under.
sealed class Task {
  final String topic;
  final String item;
  const Task({required this.topic, this.item = ''});
}

class ChoiceTask extends Task {
  final String question;
  final List<String> options;
  final int correctIndex;
  final String explanation;

  const ChoiceTask({
    required super.topic,
    super.item,
    required this.question,
    required this.options,
    required this.correctIndex,
    required this.explanation,
  });
}

/// The word is typed or spoken.
class WordTask extends Task {
  final StudyPrompt prompt;
  WordTask(this.prompt, {required super.topic});
}

/// [sentence] is put together from its words, from [meaning] or, without one,
/// by ear.
class BuildTask extends Task {
  final String sentence;
  final String meaning;
  BuildTask({required this.sentence, required this.meaning})
      : super(topic: sentenceTopic(sentence));
}

/// The words of [sentence] without their punctuation.
List<String> sentenceTiles(String sentence) => [
      for (final t in sentence.split(RegExp(r'\s+')))
        t.replaceAll(RegExp(r'[.,!?;:"]'), ''),
    ].where((t) => t.isNotEmpty).toList();
