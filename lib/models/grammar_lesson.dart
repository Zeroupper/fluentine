import 'package:freezed_annotation/freezed_annotation.dart';

import 'vocab_word.dart';

part 'grammar_lesson.freezed.dart';
part 'grammar_lesson.g.dart';

@freezed
abstract class GrammarExample with _$GrammarExample {
  const factory GrammarExample({
    required String target,
    required String known,
  }) = _GrammarExample;

  factory GrammarExample.fromJson(Map<String, dynamic> json) =>
      _$GrammarExampleFromJson(json);
}

@freezed
abstract class GrammarSection with _$GrammarSection {
  const factory GrammarSection({
    required String heading,
    required String body,
    @Default(<GrammarExample>[]) List<GrammarExample> examples,
  }) = _GrammarSection;

  factory GrammarSection.fromJson(Map<String, dynamic> json) =>
      _$GrammarSectionFromJson(json);
}

@freezed
abstract class GrammarExercise with _$GrammarExercise {
  const factory GrammarExercise({
    required String prompt,
    required List<String> options,
    required int correctIndex,
    required String explanation,
  }) = _GrammarExercise;

  factory GrammarExercise.fromJson(Map<String, dynamic> json) =>
      _$GrammarExerciseFromJson(json);
}

/// Lightweight metadata from index.json (list screen, no full load).
@freezed
abstract class GrammarLessonMeta with _$GrammarLessonMeta {
  const factory GrammarLessonMeta({
    required String id,
    required String file,
    required String title,
    required String subtitle,
    required CefrLevel level,
  }) = _GrammarLessonMeta;

  factory GrammarLessonMeta.fromJson(Map<String, dynamic> json) =>
      _$GrammarLessonMetaFromJson(json);
}

@freezed
abstract class GrammarLesson with _$GrammarLesson {
  const factory GrammarLesson({
    required String id,
    required String title,
    required String subtitle,
    required CefrLevel level,
    required List<GrammarSection> sections,
    required List<GrammarExercise> exercises,
  }) = _GrammarLesson;

  factory GrammarLesson.fromJson(Map<String, dynamic> json) =>
      _$GrammarLessonFromJson(json);
}
