import 'package:flutter/material.dart';

import '../course.dart';
import '../l10n/tr.dart';

class AboutScreen extends StatelessWidget {
  const AboutScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(tr('About and licences'))),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(Course.current.title,
              style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 8),
          Text(
              tr('Personal language learning app for levels A1–B1: spaced-repetition '
              'flashcards, grammar lessons and AI practice.')),
          const Divider(height: 32),
          Text(tr('Data sources'), style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          if (Course.current == Course.english)
            _Attribution(
              title: 'CEFR-J Wordlist',
              body: tr('Word list and CEFR levels. © CEFR-J, CC BY-SA 4.0.'),
            ),
          _Attribution(
            title: 'Wiktionary',
            body: tr('Dictionary data for the words. Text: CC BY-SA 4.0, '
                'Wikimedia Foundation and contributors.'),
          ),
          _Attribution(
            title: 'wordfreq',
            body: tr('Frequency ranking for word selection. CC BY-SA 4.0.'),
          ),
          _Attribution(
            title: 'Google TTS (flutter_tts)',
            body: tr('Text-to-speech using the device speech engine.'),
          ),
          _Attribution(
            title: 'OpenRouter',
            body: tr('AI writing feedback and text generation (with your own API key).'),
          ),
        ],
      ),
    );
  }
}

class _Attribution extends StatelessWidget {
  final String title;
  final String body;
  const _Attribution({required this.title, required this.body});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: const TextStyle(fontWeight: FontWeight.bold)),
          Text(body, style: Theme.of(context).textTheme.bodySmall),
        ],
      ),
    );
  }
}
