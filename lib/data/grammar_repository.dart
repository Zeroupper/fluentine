import 'dart:convert';

import 'package:flutter/services.dart' show rootBundle;

import '../course.dart';
import '../models/grammar_lesson.dart';

/// Loads the bundled grammar lessons of the current course.
class GrammarRepository {
  Future<List<GrammarLessonMeta>> loadIndex() async {
    final raw = await rootBundle.loadString(Course.current.asset('grammar/index.json'));
    return (jsonDecode(raw) as List)
        .map((e) => GrammarLessonMeta.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<GrammarLesson> loadLesson(String file) async {
    final raw = await rootBundle.loadString(Course.current.asset('grammar/$file'));
    return GrammarLesson.fromJson(jsonDecode(raw) as Map<String, dynamic>);
  }
}
