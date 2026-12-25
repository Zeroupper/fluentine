import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:fluentine/data/api_key_store.dart';
import 'package:fluentine/data/app_database.dart';
import 'package:fluentine/data/settings_repository.dart';
import 'package:fluentine/screens/settings_screen.dart';
import 'package:fluentine/services/ai_service.dart';
import 'package:fluentine/text_scale.dart';
import 'package:fluentine/theme.dart';
import 'package:provider/provider.dart';
import 'package:sqflite_common_ffi/sqflite_ffi.dart';

void main() {
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));

  test('a saved key survives a restart until it is deleted', () async {
    await (await ApiKeyStore.load()).save('mine');

    final restarted = await ApiKeyStore.load();
    expect(restarted.value, 'mine');

    await restarted.delete();
    expect(restarted.hasKey, isFalse);
    expect((await ApiKeyStore.load()).hasKey, isFalse);
  });

  testWidgets('the key can be set and deleted in Settings',
      (tester) async {
    sqfliteFfiInit();
    final settings = (await tester.runAsync(() async => SettingsRepository(
          await databaseFactoryFfi.openDatabase(
            inMemoryDatabasePath,
            options: OpenDatabaseOptions(
                version: 1, onCreate: AppDatabase.createSchema),
          ),
        )))!;
    final store = await ApiKeyStore.load();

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
