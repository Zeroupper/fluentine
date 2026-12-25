import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import '../course.dart';
import '../data/settings_repository.dart';
import '../l10n/tr.dart';
import '../models/answer.dart';
import '../models/evaluation_result.dart';
import '../models/exam.dart';
import '../models/reading_exercise.dart';
import '../models/role_play.dart';
import '../models/task.dart';
import '../models/vocab_word.dart';
import 'answer_checker.dart';
import 'exam_prompts.dart';
import 'syllabus.dart';

/// A user-facing error with a displayable message.
class AiException implements Exception {
  final String message;
  AiException(this.message);
  @override
  String toString() => message;
}

/// The one weakness behind several mistakes. [examples] are indexes of the
/// mistakes that show it.
typedef PatternLesson = ({
  String title,
  String about,
  List<int> examples,
  List<ChoiceTask> tasks,
});

/// OpenRouter (OpenAI-compatible) chat client. The [http.Client] and the
/// key/model providers are injected so the whole class is unit-testable
/// without a network or secure storage.
class AiService {
  static const _url = 'https://openrouter.ai/api/v1/chat/completions';
  static const _timeout = Duration(seconds: 25);

  final http.Client client;
  final Future<String?> Function() getApiKey;
  final Future<String> Function() getModel;

  static String get _target => Course.current.target.label.toUpperCase();
  static String get _known => Course.current.known.label.toUpperCase();
  static String get _teacher =>
      'You are a teacher of $_target for $_known speakers.';

  AiService({
    required this.client,
    required this.getApiKey,
    required this.getModel,
  });

  /// Generates one short writing prompt/question for the topic+level.
  Future<String> generateWritingPrompt({
    required String topic,
    required String level,
  }) async {
    final json = await _chat(
      system:
          '$_teacher Write ONE short, '
          'clear writing prompt in $_target at CEFR ${level.toUpperCase()} level '
          'about the given topic. The student will '
          'answer it in $_target with a few sentences or a short paragraph. '
          'Return JSON only: {"prompt": "..."}.',
      user: 'Topic: $topic\nLevel: $level',
      schema: const {
        'type': 'object',
        'additionalProperties': false,
        'required': ['prompt'],
        'properties': {'prompt': {'type': 'string'}},
      },
      schemaName: 'writing_prompt',
      maxTokens: 512,
    );
    return json['prompt'] as String? ?? '';
  }

  /// Evaluates the student's writing. When [question] is given, scoring
  /// also considers how well the answer addresses that question.
  Future<SentenceEvaluation> evaluateSentence({
    required String topic,
    required String level,
    required String sentence,
    String? question,
  }) async {
    final task = (question == null || question.isEmpty)
        ? 'on the topic "$topic"'
        : 'answering this question: "$question"';
    final json = await _chat(
      system:
          '$_teacher Evaluate the '
          "student's $_target writing at CEFR ${level.toUpperCase()} level, "
          '$task. Score from 0 to 100 based on grammar, vocabulary'
          '${question == null || question.isEmpty ? '' : ', and how well it '
              'answers the question'}.\n\n'
          '${writingRubric(level)}\n\n'
          'Grade against the expectations for THIS level only: do not penalise a '
          'student for not using grammar above their level, but do flag errors in '
          'structures they should know at this level. List each concrete error '
          'with its correction. Write ALL explanations in $_known, simply and '
          'encouragingly. Return JSON only.',
      user: [
        'Topic: $topic',
        'Level: $level',
        if (question != null && question.isNotEmpty) 'Question: $question',
        'Student answer: "$sentence"',
      ].join('\n'),
      schema: SentenceEvaluation.schema,
      schemaName: 'evaluation',
      maxTokens: 2048,
    );
    return SentenceEvaluation.fromJson(json);
  }

  Future<ReadingExercise> generateReading({
    required String topic,
    required String level,
  }) async {
    final words = switch (level.toLowerCase()) {
      'a1' => '60-90',
      'a2' => '100-140',
      _ => '150-200',
    };
    final json = await _chat(
      system:
          '$_teacher Write a reading exercise. You MUST '
          'write everything in $_target except where noted.\n'
          '- "title": a short $_target title.\n'
          '- "text": the reading passage, written entirely in $_target, at CEFR '
          '${level.toUpperCase()} level, $words words long. NEVER write the text '
          'in $_known.\n'
          '- "questions": exactly 3 comprehension questions in $_target, each with '
          '3 $_target options.\n'
          '- "glossary": the 8-12 hardest $_target words from the text; "target" is the '
          'word as it stands in the text, "known" is its $_known translation.\n'
          'Return JSON only.',
      user: 'Topic: $topic\nLevel: $level',
      schema: ReadingExercise.schema,
      schemaName: 'reading',
      maxTokens: 4096,
    );
    final exercise = ReadingExercise.fromJson(json);
    final questions = [
      for (final q in exercise.questions)
        if (q.question.isNotEmpty &&
            q.correctIndex >= 0 &&
            q.correctIndex < q.options.length)
          q,
    ];
    if (exercise.text.isEmpty || questions.isEmpty) {
      throw AiException(tr('The text came back incomplete. Try again.'));
    }
    return exercise.copyWith(questions: questions);
  }

  /// Builds a whole level exam — all five sections — in one call.
  Future<Exam> generateExam({required String level}) async {
    final json = await _chat(
      system: examGenerationPrompt(level),
      user: 'Write the complete ${level.toUpperCase()} exam now.',
      schema: Exam.schema,
      schemaName: 'exam',
      // ~60 questions, two passages and two scripts in one response — far more
      // output than any single exercise, and a truncated exam is a dead exam.
      maxTokens: 16384,
      timeout: const Duration(seconds: 180),
    );
    return Exam.fromJson(json);
  }

  /// Marks a completed exam. [answers] maps question id to the student's
  /// response: the chosen option's text, or their writing. A missing or empty
  /// entry is presented as unanswered rather than omitted, so the marker
  /// returns a zero for it instead of skipping the question.
  Future<({List<QuestionMark> marks, String feedback})> gradeExam({
    required Exam exam,
    required Map<String, String> answers,
  }) async {
    final sb = StringBuffer();
    for (final part in exam.parts) {
      if (part.questions.isEmpty) continue;
      sb.writeln('## SECTION: ${part.section.name}');
      if (part.passage.isNotEmpty) {
        sb.writeln('Passage the student worked from:');
        sb.writeln(part.passage);
      }
      for (final q in part.questions) {
        final given = answers[q.id]?.trim() ?? '';
        sb.writeln('---');
        sb.writeln('id: ${q.id}');
        sb.writeln('question: ${q.prompt}');
        if (!q.isFreeText) {
          sb.writeln('options: ${q.options.join(' | ')}');
          final i = q.correctIndex;
          final correct =
              (i >= 0 && i < q.options.length) ? q.options[i] : '(unknown)';
          sb.writeln('correct answer: $correct');
        }
        sb.writeln('student answer: ${given.isEmpty ? '(no answer)' : given}');
      }
      sb.writeln();
    }

    final json = await _chat(
      system: examGradingPrompt(exam.level),
      user: sb.toString(),
      schema: QuestionMark.schema,
      schemaName: 'exam_marks',
      // One explanation per question, for every question sat.
      maxTokens: 16384,
      timeout: const Duration(seconds: 180),
    );

    return (
      marks: (json['marks'] as List? ?? [])
          .map((e) => QuestionMark.fromJson(e as Map<String, dynamic>))
          .toList(),
      feedback: json['overall_feedback'] as String? ?? '',
    );
  }

  /// Writes a whole role-play at once, so playing it needs no further requests.
  /// Without a [scene], one is invented around the [missed] words that go
  /// together; the rest are left out rather than forced in.
  Future<RolePlay> rolePlay({
    required String level,
    RolePlayScene? scene,
    List<VocabWord> missed = const [],
  }) async {
    final situation = scene != null
        ? 'You are ${scene.aiRole}. The student\'s goal: "${scene.goal}"'
        : 'The student keeps forgetting these words:\n'
            '${[for (final w in missed) '${w.target} (${w.known.first})'].join('\n')}\n'
            'Invent ONE everyday two-person situation in which several of them '
            'come up naturally. Ignore words that do not fit; never force one '
            'in.';
    final json = await _chat(
      system:
          'You write role-plays for a $_known speaker learning $_target at CEFR '
          '${level.toUpperCase()} level. $situation\n'
          '"title" is 2-4 $_target words. "turns" are 5 exchanges that make one '
          'connected conversation. In each:\n'
          '- "question": your line, in $_target, one short sentence the student '
          'answers.\n'
          '- "answer": the student\'s reply, ONE natural, grammatical $_target '
          'sentence of 4 to 6 words. The student rebuilds it from shuffled '
          'words, so only one word order may be natural: avoid adverbs of '
          'time and other words that could also go elsewhere.\n'
          '- "meaning": that reply in natural $_known.\n'
          '- "wrong": 4 single $_target words that are NOT part of the answer, '
          'as tempting mistakes: another verb form, a look-alike, a wrong '
          'preposition. None may fit into the answer and leave it correct.\n'
          '${scene != null ? '' : '- "word": the forgotten word this answer '
              'practises, copied exactly, and used in "answer", in whatever '
              'form the grammar needs. A different one in each '
              'turn where possible; "" if none fits.\n'}'
          'Return JSON only.',
      user: 'Write the role-play.',
      schema: {
        'type': 'object',
        'additionalProperties': false,
        'required': ['title', 'turns'],
        'properties': {
          'title': const {'type': 'string'},
          'turns': {
            'type': 'array',
            'items': {
              'type': 'object',
              'additionalProperties': false,
              'required': [
                if (scene == null) 'word',
                'question',
                'answer',
                'meaning',
                'wrong',
              ],
              'properties': {
                if (scene == null)
                  'word': {
                    'type': 'string',
                    'enum': [for (final w in missed) w.target, ''],
                  },
                'question': const {'type': 'string'},
                'answer': const {'type': 'string'},
                'meaning': const {'type': 'string'},
                'wrong': const {
                  'type': 'array',
                  'items': {'type': 'string'},
                },
              },
            },
          },
        },
      },
      schemaName: 'role_play',
      maxTokens: 2048,
    );
    final turns = [
      for (final t in json['turns'] as List? ?? [])
        _turn(t as Map<String, dynamic>, missed),
    ].nonNulls.toList();
    if (turns.isEmpty ||
        (scene == null && turns.every((t) => t.word == null))) {
      throw AiException(tr('Could not make a role-play, try again.'));
    }
    return (
      title: scene?.title ?? json['title'] as String? ?? tr('Role-play'),
      turns: turns,
    );
  }

  /// Finds the most important thing [mistakes] have in common, and writes a
  /// short lesson about it.
  Future<PatternLesson> patternLesson(List<Answer> mistakes) async {
    final json = await _chat(
      system:
          '$_teacher You get the '
          "student's numbered mistakes. Find the ONE weakness that explains "
          'the most of them (a $_target rule or a habit from $_known, not a '
          'single word) and write a short lesson about it.\n'
          '- "title": the weakness in 2-5 $_known words.\n'
          '- "about": 2-4 short, encouraging sentences in simple $_known: '
          'what goes wrong, and the rule that fixes it, with one $_target '
          'example.\n'
          '- "examples": the numbers of the 1-3 mistakes that show it best.\n'
          '- "tasks": 6 questions that practise exactly this, no harder than '
          "the student's own sentences. \"question\": a $_target sentence "
          'with one gap written as ___. "options": 3 $_target ways to fill it, '
          'of which exactly one is correct; the wrong ones are the mistakes '
          'this student would make. "explanation": why, in one short '
          '$_known sentence. Vary the position of the correct option.\n'
          'Return JSON only.',
      user: [
        for (final (i, m) in mistakes.indexed)
          '$i. Task: ${m.question}\n   Student: ${m.given}\n'
              '   Correct: ${m.correct}',
      ].join('\n'),
      schema: const {
        'type': 'object',
        'additionalProperties': false,
        'required': ['title', 'about', 'examples', 'tasks'],
        'properties': {
          'title': {'type': 'string'},
          'about': {'type': 'string'},
          'examples': {
            'type': 'array',
            'items': {'type': 'integer'},
          },
          'tasks': {
            'type': 'array',
            'items': {
              'type': 'object',
              'additionalProperties': false,
              'required': [
                'question',
                'options',
                'correct_index',
                'explanation',
              ],
              'properties': {
                'question': {'type': 'string'},
                'options': {
                  'type': 'array',
                  'items': {'type': 'string'},
                },
                'correct_index': {'type': 'integer'},
                'explanation': {'type': 'string'},
              },
            },
          },
        },
      },
      schemaName: 'pattern_lesson',
      maxTokens: 3072,
    );
    final title = json['title'] as String? ?? '';
    final tasks = [
      for (final t in json['tasks'] as List? ?? [])
        ChoiceTask(
          topic: 'pattern:$title',
          question: t['question'] as String? ?? '',
          options: [for (final o in t['options'] as List? ?? []) '$o'],
          correctIndex: (t['correct_index'] as num?)?.toInt() ?? -1,
          explanation: t['explanation'] as String? ?? '',
        ),
    ].where((t) => t.correctIndex >= 0 && t.correctIndex < t.options.length);
    if (tasks.isEmpty) throw AiException(tr('Could not make this part, try again.'));
    return (
      title: title,
      about: json['about'] as String? ?? '',
      examples: [
        for (final i in json['examples'] as List? ?? [])
          if (i is int && i >= 0 && i < mistakes.length) i,
      ],
      tasks: tasks.toList(),
    );
  }

  /// Null when there is nothing to build.
  static RolePlayTurn? _turn(
      Map<String, dynamic> json, List<VocabWord> missed) {
    final question = json['question'] as String? ?? '';
    final answer = sentenceTiles(json['answer'] as String? ?? '');
    if (question.isEmpty || answer.length < 2) return null;
    final used = {for (final t in answer) t.toLowerCase()};
    return (
      question: question,
      meaning: json['meaning'] as String? ?? '',
      answer: answer,
      wrong: [
        for (final w in json['wrong'] as List? ?? [])
          ...sentenceTiles('$w').where((t) => !used.contains(t.toLowerCase())),
      ].take(4).toList(),
      // Only a word the answer really uses may be announced.
      word: missed
          .where((w) =>
              w.target == json['word'] && _says(answer.join(' '), w))
          .firstOrNull,
    );
  }

  /// Whole words in any of their forms: "ordered" says "order", but "good"
  /// does not say "go".
  static bool _says(String text, VocabWord word) {
    final forms = [bare(word.target), ...word.forms].map(RegExp.escape);
    final endings = Course.current.target == Language.english
        ? '(s|es|d|ed|ing|ly|r|er|st|est)?'
        : '';
    return RegExp(
            '(?<!\\p{L})(${forms.join('|')})$endings(?!\\p{L})',
            caseSensitive: false, unicode: true)
        .hasMatch(text);
  }

  Future<Map<String, dynamic>> _chat({
    required String system,
    required String user,
    required Map<String, dynamic> schema,
    required String schemaName,
    required int maxTokens,
    Duration? timeout,
  }) async {
    final key = await getApiKey();
    if (key == null || key.isEmpty) {
      throw AiException(tr('Add an OpenRouter API key in Settings.'));
    }
    final model = await getModel();
    final body = jsonEncode({
      'model': model,
      'max_tokens': maxTokens,
      // Reasoning only slows these answers down. Not sent for other models,
      // since some reject turning it off.
      if (model == SettingsRepository.defaultModel)
        'reasoning': {'effort': 'none'},
      'messages': [
        {'role': 'system', 'content': system},
        {'role': 'user', 'content': user},
      ],
      'response_format': {
        'type': 'json_schema',
        'json_schema': {'name': schemaName, 'strict': true, 'schema': schema},
      },
    });

    var attempt = 0;
    while (true) {
      attempt++;
      http.Response resp;
      try {
        resp = await client
            .post(Uri.parse(_url),
                headers: {
                  'Authorization': 'Bearer $key',
                  'content-type': 'application/json',
                },
                body: body)
            .timeout(timeout ?? _timeout);
      } on TimeoutException {
        throw AiException(tr('Timed out. Check your internet and try again.'));
      } on AiException {
        rethrow;
      } catch (_) {
        throw AiException(tr('Network error. Check your internet connection.'));
      }

      final code = resp.statusCode;
      if (code == 200) return _parse(resp.body);
      if (code == 401) {
        throw AiException(tr('Invalid API key. Check it in Settings.'));
      }
      if (code == 402) {
        throw AiException(tr('Not enough OpenRouter credit in your account.'));
      }
      if (code == 429 && attempt <= 2) {
        final wait = int.tryParse(resp.headers['retry-after'] ?? '') ?? 2;
        await Future<void>.delayed(Duration(seconds: wait.clamp(1, 10)));
        continue;
      }
      if (code >= 500 && attempt <= 3) {
        await Future<void>.delayed(Duration(seconds: 1 << (attempt - 1)));
        continue;
      }
      throw AiException(tr('Server error ({0}). Try again later.', [code]));
    }
  }

  Map<String, dynamic> _parse(String responseBody) {
    Map<String, dynamic> root;
    try {
      root = jsonDecode(responseBody) as Map<String, dynamic>;
    } catch (_) {
      throw AiException(tr('Could not read the response, try again.'));
    }
    final choices = root['choices'] as List?;
    if (choices == null || choices.isEmpty) {
      throw AiException(tr('Got an empty response, try again.'));
    }
    final choice = choices.first as Map<String, dynamic>;
    if (choice['finish_reason'] == 'length') {
      throw AiException(tr('The response was too long. Try again.'));
    }
    final content = (choice['message'] as Map<String, dynamic>?)?['content'];
    if (content is! String || content.trim().isEmpty) {
      throw AiException(tr('The model gave no answer, try again.'));
    }
    try {
      return jsonDecode(_stripFences(content)) as Map<String, dynamic>;
    } catch (_) {
      throw AiException(tr('Could not read the response, try again.'));
    }
  }

  /// Strip a ```json … ``` (or plain ``` … ```) fence some models add.
  static String _stripFences(String s) {
    var t = s.trim();
    if (t.startsWith('```')) {
      t = t.replaceFirst(RegExp(r'^```[a-zA-Z]*\s*'), '');
      if (t.endsWith('```')) t = t.substring(0, t.length - 3);
    }
    return t.trim();
  }
}
