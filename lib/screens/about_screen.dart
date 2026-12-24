import 'package:flutter/material.dart';

class AboutScreen extends StatelessWidget {
  const AboutScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('About and licences')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text('English for Hungarian speakers',
              style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 8),
          const Text(
              'Personal language learning app for levels A1–B1: spaced-repetition '
              'flashcards, grammar lessons and AI practice.'),
          const Divider(height: 32),
          Text('Data sources', style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          const _Attribution(
            title: 'CEFR-J Wordlist',
            body: 'Word list and CEFR levels. © CEFR-J, CC BY-SA 4.0.',
          ),
          const _Attribution(
            title: 'Wiktionary',
            body:
                'Hungarian translations from a Wiktionary-based dictionary. Text: CC BY-SA 4.0, '
                'Wikimedia Foundation and contributors.',
          ),
          const _Attribution(
            title: 'wordfreq',
            body: 'Frequency ranking for word selection. CC BY-SA 4.0.',
          ),
          const _Attribution(
            title: 'Google TTS (flutter_tts)',
            body: 'Text-to-speech using the device speech engine.',
          ),
          const _Attribution(
            title: 'OpenRouter',
            body: 'AI writing feedback and text generation (with your own API key).',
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
