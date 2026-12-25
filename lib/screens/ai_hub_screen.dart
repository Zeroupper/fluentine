import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../course.dart';
import '../data/api_key_store.dart';
import '../l10n/tr.dart';
import '../models/answer.dart';
import '../widgets/app_shell.dart';
import 'exam_screen.dart';
import 'listening_screen.dart';
import 'reading_screen.dart';
import 'role_play_screen.dart';
import 'sentence_practice_screen.dart';
import 'speaking_screen.dart';

class AiHubScreen extends StatelessWidget {
  const AiHubScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final hasKey = context.watch<ApiKeyStore>().hasKey;
    return AppShell(
      title: tr('Practice'),
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // On-device, so it works without a key.
          _tile(context, Skill.speaking, tr('Say a sentence out loud.'),
              const SpeakingScreen()),
          if (!hasKey)
            Padding(
              padding: EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(tr('To use the rest, add your OpenRouter API key in '
                      'Settings.')),
                  const SizedBox(height: 12),
                  FilledButton(
                      onPressed: () => openSettings(context),
                      child: Text(tr('Open Settings'))),
                ],
              ),
            )
          else ...[
            _tile(context, Skill.rolePlay,
                tr('Talk in a real situation, word by word.'),
                const RolePlayScreen()),
            _tile(context, Skill.writing,
                tr('Write in {0} and see what to fix.',
                    [tr(Course.current.target.label)]),
                const SentencePracticeScreen()),
            _tile(context, Skill.reading, tr('Read a short text at your level.'),
                const ReadingScreen()),
            _tile(context, Skill.listening,
                tr('Listen, then answer the questions.'), const ListeningScreen()),
            _tile(context, Skill.exam, tr('The full exam for A1, A2 or B1.'),
                const ExamScreen()),
          ],
        ],
      ),
    );
  }

  Widget _tile(
      BuildContext context, Skill skill, String subtitle, Widget screen) {
    final text = Theme.of(context).textTheme;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: ListTile(
        contentPadding: const EdgeInsets.all(16),
        leading: CircleAvatar(radius: 26, child: Icon(skill.icon, size: 28)),
        title: Text(skill.label, style: text.titleLarge),
        subtitle: Text(subtitle, style: text.bodyMedium),
        onTap: () => Navigator.of(context)
            .push(MaterialPageRoute(builder: (_) => screen)),
      ),
    );
  }
}
