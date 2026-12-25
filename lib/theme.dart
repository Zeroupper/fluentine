import 'package:flutter/material.dart';

import 'data/settings_repository.dart';
import 'l10n/tr.dart';

/// Selectable app themes.
enum AppTheme {
  classic('Classic', 'Clean, neutral indigo'),
  rock70('Rock \'70', 'Burnt orange, gold, avocado');

  const AppTheme(this._label, this._blurb);

  final String _label;
  final String _blurb;

  String get label => tr(_label);
  String get blurb => tr(_blurb);

  static AppTheme byName(String? name) =>
      values.firstWhere((t) => t.name == name, orElse: () => classic);
}

/// The chosen theme, persisted in settings. [LearnApp] watches this and
/// repaints the whole app the moment it changes.
class ThemeChoice extends ValueNotifier<AppTheme> {
  ThemeChoice(this._settings, super.initial);

  final SettingsRepository _settings;

  Future<void> set(AppTheme theme) async {
    value = theme;
    await _settings.set(SettingsRepository.keyTheme, theme.name);
  }

  ThemeData get light => switch (value) {
        AppTheme.classic => _classic(Brightness.light),
        AppTheme.rock70 => _rock(Brightness.light),
      };

  ThemeData get dark => switch (value) {
        AppTheme.classic => _classic(Brightness.dark),
        AppTheme.rock70 => _rock(Brightness.dark),
      };
}

ThemeData _classic(Brightness brightness) => _themed(ColorScheme.fromSeed(
      seedColor: const Color(0xFF4F46E5),
      brightness: brightness,
      dynamicSchemeVariant: DynamicSchemeVariant.vibrant,
      contrastLevel: _contrast,
    ));

/// Above Material's standard contrast, for tired eyes.
const _contrast = 0.5;

/// The look both themes share: large text, large targets, soft corners.
///
/// No component below sets a `textStyle`/`titleTextStyle`. Left null, widgets
/// fall back to Material's resolved defaults, which are inherit:false, while
/// anything built from `textTheme` here is inherit:true. Flutter cannot lerp
/// across that, so setting one on only one theme throws mid theme-switch.
/// Size and weight are carried by `textTheme` instead.
ThemeData _themed(ColorScheme scheme) {
  final base = ThemeData(colorScheme: scheme, useMaterial3: true);
  final text = base.textTheme;
  const buttonSize = WidgetStatePropertyAll(Size(64, 56));
  final rounded = RoundedRectangleBorder(borderRadius: BorderRadius.circular(16));
  return base.copyWith(
    scaffoldBackgroundColor: scheme.surface,
    textTheme: text.copyWith(
      headlineMedium: text.headlineMedium?.copyWith(fontWeight: FontWeight.w800),
      headlineSmall: text.headlineSmall?.copyWith(fontWeight: FontWeight.w800),
      titleLarge: text.titleLarge?.copyWith(fontWeight: FontWeight.w800),
      titleMedium:
          text.titleMedium?.copyWith(fontSize: 18, fontWeight: FontWeight.w700),
      bodyLarge: text.bodyLarge?.copyWith(fontSize: 18),
      bodyMedium: text.bodyMedium?.copyWith(fontSize: 16),
      bodySmall: text.bodySmall
          ?.copyWith(fontSize: 14, color: scheme.onSurfaceVariant),
      labelLarge:
          text.labelLarge?.copyWith(fontSize: 17, fontWeight: FontWeight.w700),
      labelMedium: text.labelMedium?.copyWith(fontSize: 14),
    ),
    cardTheme: CardThemeData(
      color: scheme.surfaceContainer,
      elevation: 0,
      margin: const EdgeInsets.symmetric(vertical: 6),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: ButtonStyle(
        minimumSize: buttonSize,
        shape: WidgetStatePropertyAll(rounded),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: ButtonStyle(
        minimumSize: buttonSize,
        shape: WidgetStatePropertyAll(rounded),
        side: WidgetStatePropertyAll(BorderSide(color: scheme.outline, width: 2)),
      ),
    ),
    textButtonTheme: const TextButtonThemeData(
      style: ButtonStyle(minimumSize: buttonSize),
    ),
    chipTheme: ChipThemeData(
      shape: const StadiumBorder(),
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 10),
      side: BorderSide(color: scheme.outline),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: scheme.surfaceContainer,
      height: 80,
      elevation: 0,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: scheme.surfaceContainerHighest,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(16),
        borderSide: BorderSide(color: scheme.outline),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(16),
        borderSide: BorderSide(color: scheme.outline),
      ),
    ),
    progressIndicatorTheme: ProgressIndicatorThemeData(
      color: scheme.primary,
      linearTrackColor: scheme.surfaceContainerHighest,
      linearMinHeight: 10,
      borderRadius: BorderRadius.circular(5),
    ),
  );
}

// A 1970s record-sleeve palette: burnt orange, harvest gold, avocado, on
// cream or near-black walnut.
const _burntOrange = Color(0xFFC1440E);
const _harvestGold = Color(0xFFE0A526);
const _avocado = Color(0xFF6B7F3A);
const _cream = Color(0xFFF4E7CE);
const _walnut = Color(0xFF1C1310);

ThemeData _rock(Brightness brightness) {
  final dark = brightness == Brightness.dark;
  final scheme = ColorScheme.fromSeed(
    seedColor: _burntOrange,
    brightness: brightness,
    contrastLevel: _contrast,
    // Pinned, not derived: Material's harmonisation washes the era out.
    primary: dark ? _harvestGold : _burntOrange,
    secondary: dark ? _burntOrange : _avocado,
    tertiary: _avocado,
    surface: dark ? _walnut : _cream,
  );

  final base = _themed(scheme);
  return base.copyWith(
    appBarTheme: AppBarTheme(
      backgroundColor: dark ? _walnut : _burntOrange,
      foregroundColor: dark ? _harvestGold : _cream,
      elevation: 0,
    ),
    cardTheme: base.cardTheme.copyWith(
      color: dark ? const Color(0xFF2A1E19) : const Color(0xFFFBF3E4),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
        side: BorderSide(color: scheme.primary.withValues(alpha: 0.35)),
      ),
    ),
    navigationBarTheme: base.navigationBarTheme.copyWith(
      backgroundColor: dark ? const Color(0xFF241A15) : const Color(0xFFEBD9B8),
      indicatorColor: scheme.primary.withValues(alpha: 0.28),
    ),
    dividerTheme: DividerThemeData(
      color: scheme.primary.withValues(alpha: 0.25),
      thickness: 1.5,
    ),
  );
}
