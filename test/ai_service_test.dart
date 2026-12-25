import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:learn_app/models/role_play.dart';
import 'package:learn_app/models/vocab_word.dart';
import 'package:learn_app/services/ai_service.dart';

void main() {
  String evalBody(Map<String, dynamic> content) => jsonEncode({
        'choices': [
          {
            'finish_reason': 'stop',
            'message': {'content': jsonEncode(content)}
          }
        ]
      });

  AiService service(MockClient client) => AiService(
        client: client,
        getApiKey: () async => 'testkey',
        getModel: () async => 'anthropic/claude-haiku-4.5',
      );

  test('sends the correct request shape and parses the evaluation', () async {
    late http.Request seen;
    final client = MockClient((req) async {
      seen = req;
      return http.Response(
        evalBody({
          'score': 80,
          'is_correct': true,
          'corrected': 'I have a dog.',
          'errors': [],
          'explanation': 'Helyes mondat.',
        }),
        200,
      );
    });

    final result = await service(client).evaluateSentence(
        topic: 'animals', level: 'a1', sentence: 'I have a dog.');

    expect(seen.url.toString(),
        'https://openrouter.ai/api/v1/chat/completions');
    expect(seen.headers['Authorization'], 'Bearer testkey');
    final body = jsonDecode(seen.body) as Map<String, dynamic>;
    expect(body['model'], 'anthropic/claude-haiku-4.5');
    expect(body['response_format']['type'], 'json_schema');
    expect(result.score, 80);
    expect(result.isCorrect, true);
  });

  test('strips a code fence around the JSON content', () async {
    final client = MockClient((req) async => http.Response(
          jsonEncode({
            'choices': [
              {
                'finish_reason': 'stop',
                'message': {
                  'content':
                      '```json\n{"score":50,"is_correct":false,"corrected":"x","errors":[],"explanation":"y"}\n```'
                }
              }
            ]
          }),
          200,
        ));
    final r = await service(client)
        .evaluateSentence(topic: 't', level: 'a1', sentence: 's');
    expect(r.score, 50);
  });

  test('401 -> invalid key message', () async {
    final client = MockClient((req) async => http.Response('no', 401));
    expect(
      () => service(client)
          .evaluateSentence(topic: 't', level: 'a1', sentence: 's'),
      throwsA(isA<AiException>()
          .having((e) => e.message, 'msg', contains('Invalid API key'))),
    );
  });

  test('402 -> out of credit message', () async {
    final client = MockClient((req) async => http.Response('no', 402));
    expect(
      () => service(client)
          .evaluateSentence(topic: 't', level: 'a1', sentence: 's'),
      throwsA(isA<AiException>()
          .having((e) => e.message, 'msg', contains('credit'))),
    );
  });

  test('malformed JSON content -> friendly parse error', () async {
    final client = MockClient((req) async => http.Response(
          jsonEncode({
            'choices': [
              {
                'finish_reason': 'stop',
                'message': {'content': 'not json at all'}
              }
            ]
          }),
          200,
        ));
    expect(
      () => service(client)
          .evaluateSentence(topic: 't', level: 'a1', sentence: 's'),
      throwsA(isA<AiException>()
          .having((e) => e.message, 'msg', contains('Could not read'))),
    );
  });

  test('missing API key -> settings prompt, no request made', () async {
    var called = false;
    final client = MockClient((req) async {
      called = true;
      return http.Response('', 200);
    });
    final svc = AiService(
      client: client,
      getApiKey: () async => null,
      getModel: () async => 'm',
    );
    expect(
      () => svc.evaluateSentence(topic: 't', level: 'a1', sentence: 's'),
      throwsA(isA<AiException>()
          .having((e) => e.message, 'msg', contains('Settings'))),
    );
    expect(called, false);
  });

  test('429 then 200 -> retries and succeeds', () async {
    var n = 0;
    final client = MockClient((req) async {
      n++;
      if (n == 1) {
        return http.Response('slow down', 429, headers: {'retry-after': '1'});
      }
      return http.Response(
        evalBody({
          'score': 70,
          'is_correct': true,
          'corrected': 'ok',
          'errors': [],
          'explanation': 'jó',
        }),
        200,
      );
    });
    final r = await service(client)
        .evaluateSentence(topic: 't', level: 'a1', sentence: 's');
    expect(n, 2);
    expect(r.score, 70);
  });

  test('finish_reason length -> retry hint', () async {
    final client = MockClient((req) async => http.Response(
          jsonEncode({
            'choices': [
              {'finish_reason': 'length', 'message': {'content': '{}'}}
            ]
          }),
          200,
        ));
    expect(
      () => service(client)
          .evaluateSentence(topic: 't', level: 'a1', sentence: 's'),
      throwsA(isA<AiException>()
          .having((e) => e.message, 'msg', contains('too long'))),
    );
  });

  group('role-play', () {
    VocabWord word(int id, String en, String hu) =>
        VocabWord(id: id, target: en, known: [hu], level: CefrLevel.a1);
    final go = word(1, 'go', 'menni');
    final rent = word(2, 'rent', 'bérelni');

    Map<String, dynamic> turn(String word, String answer) => {
          'word': word,
          'question': 'Well?',
          'answer': answer,
          'meaning': 'Igen.',
          'wrong': ['rents', 'the', 'a', 'on', 'at', 'in'],
        };

    test('cuts answers into tiles and announces only words they use',
        () async {
      final play = await service(MockClient((_) async => http.Response(
          evalBody({
            'title': 'New flat',
            'turns': [
              turn('rent', 'Yes, I rented a flat.'),
              turn('go', 'That is good.'), // "good" is not "go"
              turn('', ''), // nothing to build
            ],
          }),
          200))).rolePlay(level: 'a1', missed: [go, rent]);

      expect(play.title, 'New flat');
      expect(play.turns, hasLength(2));
      expect(play.turns[0].answer, ['Yes', 'I', 'rented', 'a', 'flat']);
      // Never a wrong tile that is in the answer, and no more than four.
      expect(play.turns[0].wrong, ['rents', 'the', 'on', 'at']);
      expect(play.turns[0].word, rent);
      expect(play.turns[1].word, isNull);
    });

    test('a ready-made scene keeps its own title', () async {
      late http.Request seen;
      final play = await service(MockClient((req) async {
        seen = req;
        return http.Response(
            evalBody({
              'title': 'x',
              'turns': [turn('', 'A table, please.')],
            }),
            200);
      })).rolePlay(level: 'a2', scene: RolePlayScene.restaurant);

      expect(play.title, 'Restaurant');
      final prompt = (jsonDecode(seen.body) as Map)['messages'][0]['content'];
      expect(prompt, allOf(contains('A2'), contains('waiter')));
    });

    test('a scene that uses none of the missed words is refused', () async {
      final ai = service(MockClient((_) async => http.Response(
          evalBody({
            'title': 'x',
            'turns': [turn('', 'A table, please.')],
          }),
          200)));
      expect(() => ai.rolePlay(level: 'a1', missed: [go]),
          throwsA(isA<AiException>()));
    });
  });
}
