import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:learn_app/widgets/dictation_button.dart';

void main() {
  const channel = MethodChannel('plugin.csdcorp.com/speech_to_text');
  late int listens;
  late TextEditingController input;
  late FocusNode focus;
  late bool micMode;

  Future<void> fromEngine(WidgetTester tester, String method, String arg) =>
      tester.binding.defaultBinaryMessenger.handlePlatformMessage(
        channel.name,
        channel.codec.encodeMethodCall(MethodCall(method, arg)),
        (_) {},
      );

  Future<void> endSilently(WidgetTester tester) async {
    await fromEngine(tester, 'notifyStatus', 'notListening');
    await fromEngine(tester, 'notifyStatus', 'doneNoResult');
    await tester.pump();
  }

  Future<void> pumpButton(WidgetTester tester, {bool autoListen = true}) async {
    listens = 0;
    micMode = autoListen;
    input = TextEditingController();
    focus = FocusNode();
    addTearDown(input.dispose);
    addTearDown(focus.dispose);
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(channel, (
      call,
    ) async {
      if (call.method == 'listen') {
        listens++;
        await fromEngine(tester, 'notifyStatus', 'listening');
      }
      return true;
    });
    await tester.pumpWidget(MaterialApp(
      home: Scaffold(
        body: Column(children: [
          TextField(controller: input, focusNode: focus),
          DictationButton(
            controller: input,
            focusNode: focus,
            localeId: 'hu_HU',
            autoListen: autoListen,
            onAutoListenChanged: (on) => micMode = on,
            recognize: (heard) => heard == 'kutya' ? heard : null,
            onRecognized: () {},
          ),
        ]),
      ),
    ));
    await tester.pump();
    await tester.pump();
  }

  /// Unmounts the button so its silence timer is cancelled.
  Future<void> unmount(WidgetTester tester) =>
      tester.pumpWidget(const SizedBox());

  testWidgets('listens without a tap and fills the field', (tester) async {
    await pumpButton(tester);
    expect(listens, 1);
    expect(find.byIcon(Icons.mic), findsOneWidget);
    expect(focus.hasFocus, isFalse);

    await fromEngine(
      tester,
      'textRecognition',
      jsonEncode({
        'alternates': [
          {'recognizedWords': 'kutya', 'confidence': 0.9},
        ],
        'resultType': 0,
      }),
    );
    expect(input.text, 'kutya');
    await endSilently(tester);
    expect(listens, 1);
    await unmount(tester);
  });

  testWidgets('silence restarts the mic, but not forever', (tester) async {
    await pumpButton(tester);
    for (var i = 0; i < 10; i++) {
      await endSilently(tester);
    }
    expect(listens, 6);
    await unmount(tester);
  });

  testWidgets('focusing the field stops the mic', (tester) async {
    await pumpButton(tester);
    focus.requestFocus();
    await tester.pump();
    await endSilently(tester);
    expect(listens, 1);
    expect(find.byIcon(Icons.mic_none), findsOneWidget);
    await unmount(tester);
  });

  testWidgets('stopping before speaking turns mic mode off', (tester) async {
    await pumpButton(tester);
    await tester.tap(find.byType(DictationButton));
    await endSilently(tester);
    expect(micMode, isFalse);
    expect(listens, 1);
    await unmount(tester);
    await tester.pump(const Duration(seconds: 3));
  });

  testWidgets('with mic mode off the field is focused instead', (tester) async {
    await pumpButton(tester, autoListen: false);
    expect(listens, 0);
    expect(focus.hasFocus, isTrue);
    await unmount(tester);
  });
}
