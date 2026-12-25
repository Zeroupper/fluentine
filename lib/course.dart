/// A language the app teaches or explains things in.
enum Language {
  english('English', 'en_US'),
  hungarian('Hungarian', 'hu_HU'),
  danish('Danish', 'da_DK');

  const Language(this.label, this.locale);

  /// In English, for the AI and as the key of its translation.
  final String label;

  final String locale;
}

/// What is learnt, and the language it is explained in. The menus are in the
/// [target] language. Every course has its own database, so progress, mistakes
/// and lessons never mix.
enum Course {
  english(
    title: 'Angol, magyarul',
    flag: '🇬🇧',
    known: Language.hungarian,
    target: Language.english,
    folder: 'en',
    database: 'learn_app.db',
  ),
  danish(
    title: 'Danish, from English',
    flag: '🇩🇰',
    known: Language.english,
    target: Language.danish,
    folder: 'da',
    database: 'learn_app_da.db',
  );

  const Course({
    required this.title,
    required this.flag,
    required this.known,
    required this.target,
    required this.folder,
    required this.database,
  });

  /// In the [known] language, to find the way back from menus not understood.
  final String title;
  final String flag;
  final Language known;
  final Language target;
  final String folder;
  final String database;

  /// The one being studied. Everything is loaded for it, so only `startApp`
  /// may change it.
  static Course current = english;

  String asset(String path) => 'assets/data/$folder/$path';
}
