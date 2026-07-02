import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:hive_flutter/hive_flutter.dart';
import 'data/models/customer_model.dart';
import 'data/models/transaction_model.dart';
import 'data/repositories/wallet_repository.dart';
import 'bloc/wallet_bloc.dart';
import 'views/login_screen.dart';
import 'services/firebase_service.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  // Initialize Firebase (fails gracefully if not configured)
  final firebaseService = FirebaseService();
  await firebaseService.initialize();

  // Initialize Hive local database
  await Hive.initFlutter();
  
  // Register database adapters
  Hive.registerAdapter(CustomerModelAdapter());
  Hive.registerAdapter(TransactionModelAdapter());
  Hive.registerAdapter(OrderItemModelAdapter());
  Hive.registerAdapter(TransactionTypeAdapter());
  
  // Open data storage boxes
  final customerBox = await Hive.openBox<CustomerModel>('customers');
  final transactionBox = await Hive.openBox<TransactionModel>('transactions');
  
  final repository = WalletRepository(
    customerBox: customerBox,
    transactionBox: transactionBox,
  );
  
  // Seed sample database if first run is empty
  if (customerBox.isEmpty) {
    await repository.seedSampleData();
  } else {
    // Attempt background sync if network is present
    await repository.syncWithCloud();
  }

  runApp(TeaDropApp(repository: repository));
}

class TeaDropApp extends StatelessWidget {
  final WalletRepository repository;

  const TeaDropApp({super.key, required this.repository});

  @override
  Widget build(BuildContext context) {
    return RepositoryProvider.value(
      value: repository,
      child: BlocProvider(
        create: (context) => WalletBloc(repository)..add(LoadInitialDataEvent()),
        child: MaterialApp(
          title: 'TeaDrop Wallet',
          debugShowCheckedModeBanner: false,
          theme: ThemeData(
            useMaterial3: true,
            colorScheme: ColorScheme.fromSeed(
              seedColor: const Color(0xFFF59E0B), // Warm amber accent
              brightness: Brightness.dark,
              primary: const Color(0xFFD97706),
              secondary: const Color(0xFF10B981), // Emerald
              background: const Color(0xFF09090B), // Zinc-950
              surface: const Color(0xFF18181B), // Zinc-900
            ),
            scaffoldBackgroundColor: const Color(0xFF09090B),
            fontFamily: 'Roboto',
            cardTheme: const CardTheme(
              color: Color(0xFF18181B),
              elevation: 4,
              margin: EdgeInsets.zero,
            ),
          ),
          themeMode: ThemeMode.dark, // Default dark theme for high-fidelity professional vibes
          home: const LoginScreen(),
        ),
      ),
    );
  }
}
