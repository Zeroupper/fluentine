import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// The OpenRouter API key: the one saved in Settings, else the one built in
/// with `--dart-define=OPENROUTER_API_KEY=…`. Empty when there is neither.
class ApiKeyStore extends ValueNotifier<String> {
  ApiKeyStore._(String? saved, this._builtIn)
      : _saved = saved,
        super(saved ?? _builtIn);

  static const storageKey = 'openrouter_api_key';
  static const _storage = FlutterSecureStorage();

  final String _builtIn;
  String? _saved;

  bool get hasKey => value.isNotEmpty;
  bool get isSaved => _saved != null;

  static Future<ApiKeyStore> load({
    String builtIn = const String.fromEnvironment('OPENROUTER_API_KEY'),
  }) async {
    String? saved;
    try {
      saved = await _storage.read(key: storageKey);
    } catch (e) {
      // An unreadable keystore must not stop the app from starting.
      debugPrint('API key unreadable: $e');
    }
    return ApiKeyStore._(saved, builtIn);
  }

  Future<void> save(String key) async {
    await _storage.write(key: storageKey, value: key);
    _update(key);
  }

  /// Falls back to the built-in key, if there is one.
  Future<void> delete() async {
    await _storage.delete(key: storageKey);
    _update(null);
  }

  void _update(String? saved) {
    _saved = saved;
    value = saved ?? _builtIn;
    // Saving a key equal to the built-in one changes only [isSaved].
    notifyListeners();
  }
}
