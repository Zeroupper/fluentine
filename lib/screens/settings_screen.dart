import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../controllers/dashboard_controller.dart';
import '../course.dart';
import '../data/api_key_store.dart';
import '../data/app_database.dart';
import '../data/settings_repository.dart';
import '../l10n/tr.dart';
import '../services/ai_service.dart';
import '../start_app.dart';
import '../text_scale.dart';
import '../theme.dart';
import '../widgets/lightning_route.dart';
import 'about_screen.dart';
import 'streak_celebration_screen.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  final _model = TextEditingController();
  int? _sessionSize;

  /// Any number could be typed in here once, so the saved one stays on offer.
  final _sessionSizes = {10, 20, 30, 50};

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final settings = context.read<SettingsRepository>();
    _model.text = await settings.model();
    final size = await settings.sessionSize();
    if (!mounted) return;
    setState(() {
      _sessionSize = size;
      _sessionSizes.add(size);
    });
  }

  @override
  void dispose() {
    _model.dispose();
    super.dispose();
  }

  Future<void> _saveModel() async {
    final m = _model.text.trim();
    if (m.isNotEmpty) {
      await context.read<SettingsRepository>().set(SettingsRepository.keyModel, m);
    }
  }

  void _setSessionSize(int size) {
    setState(() => _sessionSize = size);
    context
        .read<SettingsRepository>()
        .set(SettingsRepository.keySessionSize, '$size');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(tr('Settings'))),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const _CourseSetting(),
          const Divider(height: 32),
          Text(tr('OpenRouter API key'),
              style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 4),
          const _ApiKeySetting(),
          const Divider(height: 32),
          const _FontScaleSetting(),
          const Divider(height: 32),
          Text(tr('Cards per session'),
              style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          if (_sessionSize case final size?)
            SegmentedButton<int>(
              showSelectedIcon: false,
              segments: [
                for (final n in _sessionSizes.toList()..sort())
                  ButtonSegment(value: n, label: Text('$n')),
              ],
              selected: {size},
              onSelectionChanged: (s) => _setSessionSize(s.first),
            ),
          const Divider(height: 32),
          const _ThemeSetting(),
          const Divider(height: 32),
          const _ProgressSetting(),
          const Divider(height: 32),
          ExpansionTile(
            title: Text(tr('Advanced')),
            tilePadding: EdgeInsets.zero,
            childrenPadding: const EdgeInsets.symmetric(vertical: 8),
            shape: const Border(),
            children: [
              TextField(
                controller: _model,
                onEditingComplete: _saveModel,
                onTapOutside: (_) => _saveModel(),
                decoration: InputDecoration(
                  border: const OutlineInputBorder(),
                  labelText: tr('AI model'),
                  helperText: tr('e.g. {0}', [SettingsRepository.defaultModel]),
                ),
              ),
              const SizedBox(height: 8),
              ListTile(
                leading: const Icon(Icons.local_fire_department,
                    color: Colors.deepOrange),
                title: Text(tr('View streak screen')),
                trailing: const Icon(Icons.chevron_right),
                contentPadding: EdgeInsets.zero,
                onTap: () {
                  // Uses the real streak, so it previews exactly what the
                  // day's first finished exercise would show.
                  final streak = context.read<StatsStore>().stats?.streak ?? 0;
                  Navigator.of(context).push(lightningStrikeRoute(
                    StreakCelebrationScreen(streak: streak == 0 ? 1 : streak),
                  ));
                },
              ),
            ],
          ),
          ListTile(
            leading: const Icon(Icons.info_outline),
            title: Text(tr('About and licences')),
            trailing: const Icon(Icons.chevron_right),
            contentPadding: EdgeInsets.zero,
            onTap: () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const AboutScreen())),
          ),
        ],
      ),
    );
  }
}

/// Saves the progress of the current course to a file, or takes it back.
class _ProgressSetting extends StatelessWidget {
  const _ProgressSetting();

  Future<void> _save(BuildContext context) => _report(context, () async {
        final course = Course.current;
        final day = DateTime.now().toIso8601String().substring(0, 10);
        final path = await FilePicker.saveFile(
          fileName: 'fluentine-${course.name}-$day.db',
          bytes: await AppDatabase.backup(course),
        );
        return path == null ? null : tr('Progress saved.');
      });

  Future<void> _restore(BuildContext context) => _report(context, () async {
        final file = await FilePicker.pickFile();
        if (file == null || !context.mounted) return null;
        final sure = await showDialog<bool>(
          context: context,
          builder: (context) => AlertDialog(
            title: Text(tr('Replace your progress?')),
            content: Text(tr('The progress in {0} on this phone is replaced by the file.',
                [tr(Course.current.target.label)])),
            actions: [
              TextButton(
                  onPressed: () => Navigator.pop(context, false),
                  child: Text(tr('Cancel'))),
              FilledButton(
                  onPressed: () => Navigator.pop(context, true),
                  child: Text(tr('Replace'))),
            ],
          ),
        );
        if (sure != true) return null;
        await AppDatabase.restore(Course.current, await file.readAsBytes());
        await startApp();
        return null;
      });

  /// Shows what [action] returns, or that it failed.
  Future<void> _report(
      BuildContext context, Future<String?> Function() action) async {
    final messenger = ScaffoldMessenger.of(context);
    String? message;
    try {
      message = await action();
    } catch (e) {
      debugPrint('Progress file: $e');
      message = tr('That did not work. Your progress has not changed.');
    }
    if (message != null && messenger.mounted) {
      messenger.showSnackBar(SnackBar(content: Text(message)));
    }
  }

  @override
  Widget build(BuildContext context) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(tr('Your progress'),
              style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 4),
          Text(tr('Save it to a file to move it to another phone.')),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            children: [
              FilledButton(
                  onPressed: () => _save(context),
                  child: Text(tr('Save progress'))),
              OutlinedButton(
                  onPressed: () => _restore(context),
                  child: Text(tr('Restore progress'))),
            ],
          ),
        ],
      );
}

/// Saves, tests and deletes the OpenRouter key. The saved key is never shown.
class _ApiKeySetting extends StatefulWidget {
  const _ApiKeySetting();

  @override
  State<_ApiKeySetting> createState() => _ApiKeySettingState();
}

class _ApiKeySettingState extends State<_ApiKeySetting> {
  final _input = TextEditingController();
  bool _busy = false;
  bool _replacing = false;

  @override
  void dispose() {
    _input.dispose();
    super.dispose();
  }

  /// Runs [action] with the buttons disabled, then reports how it went.
  Future<void> _run(Future<void> Function() action, String success) async {
    setState(() => _busy = true);
    var message = success;
    try {
      await action();
    } on AiException catch (e) {
      message = e.message;
    } catch (_) {
      message = tr('Something went wrong, try again.');
    }
    if (!mounted) return;
    setState(() => _busy = false);
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(message)));
  }

  Future<void> _save() => _run(() async {
        await context.read<ApiKeyStore>().save(_input.text.trim());
        _input.clear();
        _replacing = false;
      }, tr('API key saved.'));

  Future<void> _delete() =>
      _run(context.read<ApiKeyStore>().delete, tr('Saved API key deleted.'));

  Future<void> _test() => _run(
      () => context.read<AiService>().evaluateSentence(
          topic: 'test', level: 'a1', sentence: 'This is a test.'),
      tr('Test passed! The key and model work.'));

  @override
  Widget build(BuildContext context) {
    final apiKey = context.watch<ApiKeyStore>();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(apiKey.hasKey ? Icons.check_circle : Icons.cancel,
                color: apiKey.hasKey ? Colors.green : Colors.grey, size: 20),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                apiKey.hasKey ? tr('Your own key is saved.') : tr('Not set.'),
                style: TextStyle(color: Colors.grey.shade700),
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        if (apiKey.hasKey && !_replacing)
          Wrap(
            spacing: 8,
            children: [
              OutlinedButton(
                onPressed: _busy ? null : _test,
                child: Text(tr('Test connection')),
              ),
              TextButton(
                onPressed:
                    _busy ? null : () => setState(() => _replacing = true),
                child: Text(tr('Replace')),
              ),
              TextButton(
                onPressed: _busy ? null : _delete,
                child: Text(tr('Delete')),
              ),
            ],
          )
        else ...[
          TextField(
            controller: _input,
            obscureText: true,
            autocorrect: false,
            enableSuggestions: false,
            decoration: InputDecoration(
              border: const OutlineInputBorder(),
              hintText: 'sk-or-…',
              helperText: tr('Get a key at openrouter.ai/keys'),
            ),
          ),
          const SizedBox(height: 8),
          ValueListenableBuilder(
            valueListenable: _input,
            builder: (_, input, _) => FilledButton(
              onPressed: _busy || input.text.trim().isEmpty ? null : _save,
              child: Text(tr('Save')),
            ),
          ),
        ],
      ],
    );
  }
}

/// Theme picker; the app repaints under it the moment a tile is tapped.
class _ThemeSetting extends StatelessWidget {
  const _ThemeSetting();

  @override
  Widget build(BuildContext context) {
    final choice = context.watch<ThemeChoice>();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(tr('Theme'), style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 4),
        RadioGroup<AppTheme>(
          groupValue: choice.value,
          onChanged: (t) => choice.set(t!),
          child: Column(
            children: [
              for (final theme in AppTheme.values)
                RadioListTile<AppTheme>(
                  value: theme,
                  contentPadding: EdgeInsets.zero,
                  title: Text(theme.label),
                  subtitle: Text(theme.blurb),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Live font-size slider; the whole app (including this preview) rescales.
class _FontScaleSetting extends StatelessWidget {
  const _FontScaleSetting();

  @override
  Widget build(BuildContext context) {
    final textScale = context.watch<TextScale>();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(tr('Text size'), style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 4),
        Text(tr('Preview: text in the app will be this size.')),
        Row(
          children: [
            const Text('A', style: TextStyle(fontSize: 12)),
            Expanded(
              child: Slider(
                value: textScale.value.clamp(TextScale.min, TextScale.max),
                min: TextScale.min,
                max: TextScale.max,
                divisions: ((TextScale.max - TextScale.min) / 0.05).round(),
                label: '${(textScale.value * 100).round()}%',
                onChanged: (v) => textScale.set(v),
              ),
            ),
            const Text('A', style: TextStyle(fontSize: 22)),
          ],
        ),
      ],
    );
  }
}

/// What to learn. Switching opens the other course from its home screen.
class _CourseSetting extends StatelessWidget {
  const _CourseSetting();

  Future<void> _choose(BuildContext context, Course course) async {
    if (course == Course.current) return;
    await context
        .read<SettingsRepository>()
        .set(SettingsRepository.keyCourse, course.name);
    await startApp();
  }

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(tr('I want to learn'), style: text.titleMedium),
        const SizedBox(height: 4),
        Text(tr('Each language keeps its own progress.')),
        const SizedBox(height: 8),
        for (final course in Course.values)
          Card(
            clipBehavior: Clip.antiAlias,
            child: ListTile(
              contentPadding:
                  const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              leading: Text(course.flag, style: text.headlineMedium),
              title: Text(course.title, style: text.titleMedium),
              trailing: course == Course.current
                  ? Icon(Icons.check_circle,
                      color: Theme.of(context).colorScheme.primary, size: 28)
                  : null,
              onTap: () => _choose(context, course),
            ),
          ),
      ],
    );
  }
}
