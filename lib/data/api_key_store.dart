import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// The OpenRouter API key saved in Settings; empty when there is none.
/// Never built into the app: anyone could read it out of the APK.
class ApiKeyStore extends ValueNotifier<String> {
  ApiKeyStore._(super.key);

  static const storageKey = 'openrouter_api_key';
  static const _storage = FlutterSecureStorage();

  bool get hasKey => value.isNotEmpty;

  static Future<ApiKeyStore> load() async {
    String? saved;
    try {
      saved = await _storage.read(key: storageKey);
    } catch (e) {
      // An unreadable keystore must not stop the app from starting.
      debugPrint('API key unreadable: $e');
    }
    return ApiKeyStore._(saved ?? '');
  }

  Future<void> save(String key) async {
    await _storage.write(key: storageKey, value: key);
    value = key;
  }

  Future<void> delete() async {
    await _storage.delete(key: storageKey);
    value = '';
  }
}
