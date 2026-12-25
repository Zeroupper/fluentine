import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:fluentine/models/vocab_word.dart';

void main() {
  final words = [
    for (final w in jsonDecode(
        File('assets/data/en/vocabulary.json').readAsStringSync()) as List)
      VocabWord.fromJson(w as Map<String, dynamic>),
  ];
  final infinitive = RegExp(r'ni( |$)');

  test('translations are written in Hungarian letters', () {
    final hungarian = RegExp(r'^[a-záéíóöőúüű .-]+$');
    expect([
      for (final w in words)
        for (final k in w.known)
          if (!hungarian.hasMatch(k)) '${w.id} ${w.target}: $k',
    ], isEmpty);
  });

  test('verbs are asked as Hungarian verbs', () {
    expect([
      for (final w in words)
        if (w.pos == 'verb' &&
            w.known.first != 'szüksége van' &&
            !infinitive.hasMatch(w.known.first))
          '${w.id} ${w.target}: ${w.known}',
    ], isEmpty);
  });

  test('no translation is listed twice', () {
    expect([
      for (final w in words)
        if (w.known.toSet().length != w.known.length) '${w.id} ${w.target}',
    ], isEmpty);
  });
}
