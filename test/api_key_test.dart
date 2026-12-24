import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:learn_app/data/api_key_store.dart';
import 'package:learn_app/data/app_database.dart';
import 'package:learn_app/data/settings_repository.dart';
import 'package:learn_app/screens/settings_screen.dart';
import 'package:learn_app/services/ai_service.dart';
import 'package:learn_app/text_scale.dart';
import 'package:learn_app/theme.dart';
import 'package:provider/provider.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

void main() {
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));

  test('a saved key overrides the built-in one and survives a restart',
      () async {
    await (await ApiKeyStore.load(builtIn: 'built-in')).save('mine');

    final restarted = await ApiKeyStore.load(builtIn: 'built-in');
    expect(restarted.value, 'mine');
    expect(restarted.isSaved, isTrue);
  });

  test('deleting the saved key falls back to the built-in one', () async {
    final store = await ApiKeyStore.load(builtIn: 'built-in');
    await store.save('mine');
    await store.delete();

    expect(store.value, 'built-in');
    expect((await ApiKeyStore.load(builtIn: '')).hasKey, isFalse);
  });

  testWidgets('a build without a key can be given one in Settings',
      (tester) async {
    sqfliteFfiInit();
    final settings = (await tester.runAsync(() async => SettingsRepository(
          await databaseFactoryFfi.openDatabase(
            inMemoryDatabasePath,
            options: OpenDatabaseOptions(
                version: 1, onCreate: AppDatabase.createSchema),
          ),
        )))!;
    final store = await ApiKeyStore.load(builtIn: '');

    await tester.pumpWidget(MultiProvider(
      providers: [
        Provider.value(value: settings),
        ChangeNotifierProvider.value(value: store),
        ChangeNotifierProvider(create: (_) => TextScale(settings, 1)),
        ChangeNotifierProvider(
            create: (_) => ThemeChoice(settings, AppTheme.classic)),
        Provider(
          create: (_) => AiService(
            client: MockClient((_) async => http.Response('', 401)),
            getApiKey: () async => store.value,
            getModel: () async => 'm',
          ),
        ),
      ],
      child: const MaterialApp(home: SettingsScreen()),
    ));
    expect(find.text('Not set.'), findsOneWidget);

    await tester.enterText(find.byType(TextField).first, ' sk-or-mine\n');
    await tester.pump();
    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();

    expect(store.value, 'sk-or-mine');
    expect(find.text('Your own key is saved.'), findsOneWidget);
    expect(find.text('sk-or-mine'), findsNothing);

    await tester.tap(find.text('Delete'));
    await tester.pumpAndSettle();
    expect(find.text('Not set.'), findsOneWidget);
  });
}
