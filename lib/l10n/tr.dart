import '../course.dart';
import 'danish.dart';

/// [english] in the language of the menus, with `{0}`, `{1}`… replaced by
/// [values].
String tr(String english, [List<Object> values = const []]) {
  final text = switch (Course.current.target) {
    Language.danish => danish[english] ?? english,
    _ => english,
  };
  return text.replaceAllMapped(
      RegExp(r'\{(\d)\}'), (m) => '${values[int.parse(m[1]!)]}');
}
