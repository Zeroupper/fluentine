import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../data/api_key_store.dart';
import 'exam_screen.dart';
import 'listening_screen.dart';
import 'reading_screen.dart';
import 'sentence_practice_screen.dart';
import 'speaking_screen.dart';
import '../widgets/app_shell.dart';

class AiHubScreen extends StatelessWidget {
  const AiHubScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return AppShell(
      title: 'AI practice',
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Free, on-device — no API key needed.
          _tile(
            context,
            icon: Icons.mic,
            title: 'Speaking',
            subtitle: 'Say the sentence and your phone checks your pronunciation.',
            builder: (_) => const SpeakingScreen(),
          ),
          const Divider(height: 24),
          if (!context.watch<ApiKeyStore>().hasKey)
            const Padding(
              padding: EdgeInsets.all(16),
              child: Text(
                'To use the other AI features, add your OpenRouter API key '
                'in Settings.',
                textAlign: TextAlign.center,
              ),
            )
          else ...[
            _tile(
              context,
              icon: Icons.edit_note,
              title: 'Sentence practice',
              subtitle: 'Write English sentences; the AI corrects and scores them.',
              builder: (_) => const SentencePracticeScreen(),
            ),
            _tile(
              context,
              icon: Icons.menu_book,
              title: 'Reading',
              subtitle: 'Get a text at your level, with questions.',
              builder: (_) => const ReadingScreen(),
            ),
            _tile(
              context,
              icon: Icons.headphones,
              title: 'Listening',
              subtitle: 'Listen to a text, then answer questions.',
              builder: (_) => const ListeningScreen(),
            ),
            const Divider(height: 24),
            _tile(
              context,
              icon: Icons.workspace_premium,
              title: 'Level exam',
              subtitle: 'Full five-part A1/A2/B1 exam, marked by AI.',
              builder: (_) => const ExamScreen(),
            ),
          ],
        ],
      ),
    );
  }

  Widget _tile(BuildContext context,
      {required IconData icon,
      required String title,
      required String subtitle,
      required WidgetBuilder builder}) {
    return Card(
      child: ListTile(
        leading: Icon(icon, size: 32),
        title: Text(title),
        subtitle: Text(subtitle),
        trailing: const Icon(Icons.chevron_right),
        onTap: () =>
            Navigator.of(context).push(MaterialPageRoute(builder: builder)),
      ),
    );
  }
}
