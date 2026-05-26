import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'store/app_state.dart';
import 'pages/home_page.dart';

void main() {
  runApp(const VibeCodingApp());
}

class VibeCodingApp extends StatelessWidget {
  const VibeCodingApp({super.key});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (_) => AppState(),
      child: MaterialApp(
        title: 'Vibe Coding Studio',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          brightness: Brightness.dark,
          primaryColor: const Color(0xFF7C4DFF),
          scaffoldBackgroundColor: const Color(0xFF1A1A2E),
          fontFamily: 'Arial',
          fontFamilyFallback: const ['Microsoft YaHei', 'SimHei', 'sans-serif'],
          colorScheme: const ColorScheme.dark(
            primary: Color(0xFF7C4DFF),
            secondary: Color(0xFF448AFF),
            surface: Color(0xFF1E1E2E),
          ),
        ),
        home: const HomePage(),
      ),
    );
  }
}
