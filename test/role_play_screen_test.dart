import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:fluentine/level_choice.dart';
import 'package:fluentine/data/settings_repository.dart';
import 'package:fluentine/data/answer_log.dart';
import 'package:fluentine/controllers/dashboard_controller.dart';
import 'package:fluentine/data/srs_repository.dart';
import 'package:fluentine/data/vocab_repository.dart';
import 'package:fluentine/models/vocab_word.dart';
import 'package:fluentine/screens/role_play_screen.dart';
import 'package:fluentine/services/ai_service.dart';
import 'package:fluentine/services/tts_service.dart';
import 'package:provider/provider.dart';

class _Srs extends Fake implements SrsRepository {
  _Srs(this.missed);
  final List<int> missed;

  @override
  Future<List<int>> missedWordIds({required int limit}) async => missed;
}

VocabWord _word(int id, String en, String hu) =>
    VocabWord(id: id, target: en, known: [hu], level: CefrLevel.a1);

final _vocab = VocabRepository([
  _word(1, 'rent', 'bérelni'),
  _word(2, 'lamp', 'lámpa'),
  _word(3, 'king', 'király'),
]);

class _Settings extends Fake implements SettingsRepository {
  @override
  Future<void> markSessionDone() async {}
}

final _settings = _Settings();

class _Stats extends ChangeNotifier implements StatsStore {
  @override
  DashboardStats? stats;
  @override
  Future<void> refresh() async {}
}

void main() {
  /// Serves [responses] in order; null is a failed request.
  Widget app(List<Map<String, dynamic>?> responses,
      {List<int> missed = const []}) {
    final queue = [...responses];
    final client = MockClient((_) async {
      final content = queue.removeAt(0);
      if (content == null) return http.Response('no', 400);
      return http.Response(
        jsonEncode({
          'choices': [
            {
              'message': {'content': jsonEncode(content)},
            },
          ],
        }),
        200,
        headers: {'content-type': 'application/json; charset=utf-8'},
      );
    });
    return MultiProvider(
      providers: [
        Provider<TtsService>(create: (_) => TtsService()),
        ChangeNotifierProvider(create: (_) => AnswerLog()),
        Provider<SettingsRepository>.value(value: _settings),
        ChangeNotifierProvider(
            create: (_) => LevelChoice(_settings, CefrLevel.a1)),
        ChangeNotifierProvider<StatsStore>(create: (_) => _Stats()),
        Provider<VocabRepository>.value(value: _vocab),
        Provider<SrsRepository>.value(value: _Srs(missed)),
        Provider<AiService>(
          create: (_) => AiService(
            client: client,
            getApiKey: () async => 'k',
            getModel: () async => 'm',
          ),
        ),
      ],
      child: const MaterialApp(home: RolePlayScreen()),
    );
  }

  Map<String, dynamic> turn(String word, String question, String answer) => {
        'word': word,
        'question': question,
        'answer': answer,
        'meaning': 'hu: $answer',
        'wrong': ['soup', 'blue'],
      };

  Finder tile(String where, String word) => find.descendant(
      of: find.byKey(Key(where)),
      matching: find.widgetWithText(ActionChip, word));

  Future<void> build(WidgetTester tester, String sentence) async {
    for (final word in sentence.split(' ')) {
      await tester.tap(tile('bank', word));
      await tester.pump();
    }
    await tester.tap(find.text('Check'));
    await tester.pumpAndSettle();
  }

  Future<void> open(WidgetTester tester) async {
    await tester.pumpAndSettle();
    await tester.tap(find.text('From my missed words'));
    await tester.pumpAndSettle();
  }

  testWidgets('sentences are built from tiles and missed words ticked off',
      (tester) async {
    await tester.pumpWidget(app([
      null,
      {
        'title': 'New flat',
        'turns': [
          turn('rent', 'Do you like it?', 'I rent it'),
          turn('lamp', 'What is missing?', 'A lamp'),
        ],
      },
    ], missed: [1, 2, 3]));
    await open(tester);
    expect(find.text('Pick a scene'), findsOneWidget); // it failed
    await open(tester);

    expect(find.text('Missed word: rent – bérelni'), findsOneWidget);
    expect(find.text('Do you like it?'), findsOneWidget);
    expect(find.text('hu: I rent it'), findsOneWidget);

    await build(tester, 'I soup');
    expect(find.text('Not quite'), findsOneWidget);
    expect(find.text('I rent it'), findsOneWidget);
    await tester.tap(find.text('Try again'));
    await tester.pump();
    await build(tester, 'I rent it');
    await tester.tap(find.text('Next'));
    await tester.pumpAndSettle();

    await build(tester, 'A lamp');
    await tester.tap(find.text('Next'));
    await tester.pumpAndSettle();
    expect(find.text('1 of 2 right first time'), findsOneWidget);
    Finder row(String word, IconData mark) => find.descendant(
        of: find.widgetWithText(ListTile, word),
        matching: find.byIcon(mark));
    expect(row('rent – bérelni', Icons.close), findsOneWidget);
    expect(row('lamp – lámpa', Icons.check), findsOneWidget);
  });

  testWidgets('tiles can be dragged into place and tapped out', (tester) async {
    await tester.pumpWidget(app([
      {
        'title': 'New flat',
        'turns': [turn('rent', 'Well?', 'I rent it')],
      },
    ], missed: [1, 2, 3]));
    await open(tester);

    Future<void> drag(Finder from, Finder to) async {
      final gesture = await tester.startGesture(tester.getCenter(from));
      await gesture.moveBy(const Offset(0, 30));
      await tester.pump();
      await gesture.moveTo(tester.getCenter(to));
      await tester.pump();
      await gesture.up();
      await tester.pumpAndSettle();
    }

    for (final word in ['rent', 'soup', 'it']) {
      await tester.tap(tile('bank', word));
      await tester.pump();
    }
    await tester.tap(tile('sentence', 'soup')); // taken out again
    await tester.pump();
    await drag(tile('bank', 'I'), tile('sentence', 'rent')); // put in front
    await drag(tile('sentence', 'it'), tile('sentence', 'I')); // moved first
    await drag(tile('sentence', 'it'), tile('sentence', 'rent')); // and back
    await tester.tap(find.text('Check'));
    await tester.pumpAndSettle();
    expect(find.text('Correct!'), findsOneWidget);
  });

  testWidgets('too few missed words cannot start a scene', (tester) async {
    await tester.pumpWidget(app([], missed: [1, 2]));
    await open(tester);
    expect(find.text('Opens once you have missed 3 words in Cards.'),
        findsOneWidget);
    expect(find.text('Pick a scene'), findsOneWidget);
  });
}
