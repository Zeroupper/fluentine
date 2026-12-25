import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../data/answer_log.dart';
import '../finish_exercise.dart';
import '../models/answer.dart';
import '../models/reading_exercise.dart';
import 'choice_question.dart';

/// The questions about a text. Logs each answer, and counts as an exercise
/// once all are answered.
class QuestionSet extends StatefulWidget {
  final Skill skill;
  final List<ReadingQuestion> questions;
  const QuestionSet({super.key, required this.skill, required this.questions});

  @override
  State<QuestionSet> createState() => _QuestionSetState();
}

class _QuestionSetState extends State<QuestionSet> {
  final _chosen = <int, int>{};

  void _choose(int question, int option) {
    final q = widget.questions[question];
    setState(() => _chosen[question] = option);
    context.read<AnswerLog>().add(Answer(
          skill: widget.skill,
          topic: widget.skill.name,
          question: q.question,
          given: q.options[option],
          correct: q.options[q.correctIndex],
          right: option == q.correctIndex,
        ));
    if (_chosen.length == widget.questions.length) finishExercise(context);
  }

  @override
  Widget build(BuildContext context) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (final (i, q) in widget.questions.indexed)
            Padding(
              padding: const EdgeInsets.only(top: 24),
              child: ChoiceQuestion(
                question: q.question,
                options: q.options,
                correctIndex: q.correctIndex,
                chosen: _chosen[i],
                onChosen: (option) => _choose(i, option),
              ),
            ),
        ],
      );
}
