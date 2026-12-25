import 'package:flutter/material.dart';

import '../l10n/tr.dart';
import 'vocab_word.dart';

/// A ready-made situation. The other source of scenes is the missed words.
enum RolePlayScene {
  restaurant(
    'Restaurant',
    Icons.restaurant,
    aiRole: 'a waiter serving the student in a restaurant',
    goal: 'Order a meal and a drink, then ask for the bill.',
  ),
  doctor(
    'At the doctor',
    Icons.medical_services,
    aiRole: 'a family doctor seeing the student as a patient',
    goal: 'Describe what is wrong and find out what you should do.',
  ),
  jobInterview(
    'Job interview',
    Icons.work,
    aiRole: 'a friendly manager interviewing the student for a job',
    goal: 'Introduce yourself, describe your experience and ask a question '
        'about the job.',
  );

  const RolePlayScene(
    this._title,
    this.icon, {
    required this.aiRole,
    required this._goal,
  });

  final String _title;
  final IconData icon;
  final String aiRole;
  final String _goal;

  String get title => tr(_title);
  String get goal => tr(_goal);
}

/// One exchange: the partner says [question], and the student builds [answer],
/// whose meaning is [meaning], out of word tiles. [wrong] are tiles that do not
/// belong, and [word] is the missed word the answer practises.
typedef RolePlayTurn = ({
  String question,
  String meaning,
  List<String> answer,
  List<String> wrong,
  VocabWord? word,
});

typedef RolePlay = ({String title, List<RolePlayTurn> turns});
