import 'dart:convert';

import 'package:flutter/services.dart' show rootBundle;

import '../course.dart';
import '../models/vocab_word.dart';
import '../services/answer_checker.dart';

/// Loads the bundled vocabulary asset into memory once at startup.
class VocabRepository {
  final List<VocabWord> words;
  final Map<int, VocabWord> _byId;
  final Map<String, VocabWord> _byTarget;
  final Map<String, Set<String>> _byKnown;

  VocabRepository(this.words)
      : _byId = {for (final w in words) w.id: w},
        _byTarget = {
          for (final w in words.reversed)
            for (final form in w.forms) form.toLowerCase(): w,
          for (final w in words.reversed) ...{
            bare(w.target).toLowerCase(): w,
            w.target.toLowerCase(): w,
          },
        },
        _byKnown = _reverseIndex(words);

  static Map<String, Set<String>> _reverseIndex(List<VocabWord> words) {
    final index = <String, Set<String>>{};
    for (final w in words) {
      for (final meaning in w.known) {
        (index[meaning.toLowerCase()] ??= <String>{}).add(w.target);
      }
    }
    return index;
  }

  /// Every word in the deck that translates what [word] is asked by: "csak" is
  /// both *just* and *only*. Its other meanings are not on screen, so a word
  /// that shares only those is a wrong answer.
  List<String> targetSynonyms(VocabWord word) => {
        word.target,
        ...?_byKnown[word.known.first.toLowerCase()],
      }.toList();

  static Future<VocabRepository> load(Course course) async {
    final raw = await rootBundle.loadString(course.asset('vocabulary.json'));
    final list = (jsonDecode(raw) as List)
        .map((e) => VocabWord.fromJson(e as Map<String, dynamic>))
        .toList();
    return VocabRepository(list);
  }

  /// Whether [text] is a word of the deck, in either language.
  bool knows(String text) =>
      _byTarget.containsKey(text.toLowerCase()) ||
      _byKnown.containsKey(text.toLowerCase());

  VocabWord? byId(int id) => _byId[id];

  /// By any of its forms.
  VocabWord? byTarget(String text) => _byTarget[text.toLowerCase()];

  List<VocabWord> byLevel(CefrLevel level) =>
      words.where((w) => w.level == level).toList();

  int get count => words.length;
}
