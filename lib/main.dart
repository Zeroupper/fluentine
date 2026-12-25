import 'package:flutter/widgets.dart';

import 'start_app.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await startApp();
}
