import 'package:freezed_annotation/freezed_annotation.dart';

part 'vocab_word.freezed.dart';
part 'vocab_word.g.dart';

enum CefrLevel {
  a1,
  a2,
  b1;

  static CefrLevel fromString(String s) =>
      CefrLevel.values.firstWhere((l) => l.name == s.toLowerCase());

  String get label => name.toUpperCase();
}

/// A single vocabulary entry loaded from the bundled asset. Immutable.
@freezed
abstract class VocabWord with _$VocabWord {
  const factory VocabWord({
    required int id,
    /// In the language being learnt, with its article or infinitive marker:
    /// "en hund", "at spise".
    required String target,

    /// Other forms it takes in a sentence: "hunden", "spiste".
    @Default(<String>[]) List<String> forms,

    /// What it means; the first is the one asked.
    required List<String> known,
    required CefrLevel level,
    @Default('') String pos,
  }) = _VocabWord;

  factory VocabWord.fromJson(Map<String, dynamic> json) =>
      _$VocabWordFromJson(json);
}
