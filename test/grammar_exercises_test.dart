import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

void main() {
  final exercises = [
    for (final course in ['en', 'da'])
      for (final f in Directory('assets/data/$course/grammar')
          .listSync()
          .whereType<File>()
          .where((f) => !f.path.endsWith('index.json')))
        for (final (i, e)
            in ((jsonDecode(f.readAsStringSync()) as Map)['exercises'] as List)
                .indexed)
          (at: '${f.path} #$i', e: e as Map<String, dynamic>),
  ];

  test('every exercise has distinct options and a valid answer', () {
    expect([
      for (final (:at, :e) in exercises)
        if ((e['options'] as List).toSet().length !=
                (e['options'] as List).length ||
            (e['correct_index'] as int) >= (e['options'] as List).length)
          at,
    ], isEmpty);
  });

  test('every option fills every blank', () {
    expect([
      for (final (:at, :e) in exercises)
        for (final o in e['options'] as List)
          if ((o as String).split('/').length !=
              '___'.allMatches(e['prompt'] as String).length)
            '$at: $o',
    ], isEmpty);
  });
}
