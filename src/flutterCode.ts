/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface FlutterFile {
  path: string;
  language: string;
  content: string;
}

export const FLUTTER_PROJECT_CODE: FlutterFile[] = [
  {
    path: 'pubspec.yaml',
    language: 'yaml',
    content: `name: teadrop_wallet
description: TeaDrop Wallet - Customer Wallet & Order Management System for Tea Supply.
version: 1.0.0+1

environment:
  sdk: '>=3.0.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
  flutter_bloc: ^8.1.3
  hive: ^2.2.3
  hive_flutter: ^1.1.0
  qr_flutter: ^4.1.0
  mobile_scanner: ^3.5.2
  uuid: ^4.3.3
  intl: ^0.19.0
  path_provider: ^2.1.1
  cupertino_icons: ^1.0.6
  pdf: ^3.10.8
  excel: ^4.0.6
  firebase_core: ^2.27.0
  cloud_firestore: ^4.15.8
  firebase_auth: ^4.17.8
  open_file: ^3.3.2

dev_dependencies:
  flutter_test:
    sdk: flutter
  hive_generator: ^2.0.1
  build_runner: ^2.4.8

flutter:
  uses-material-design: true
`
  },
  {
    path: 'lib/main.dart',
    language: 'dart',
    content: `import 'package:flutter/material.dart';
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
`
  },
  {
    path: 'lib/data/models/customer_model.dart',
    language: 'dart',
    content: `import 'package:hive/hive.dart';

part 'customer_model.g.dart';

@HiveType(typeId: 0)
class CustomerModel extends HiveObject {
  @HiveField(0)
  final String id; // TD001, etc.

  @HiveField(1)
  final String shopName;

  @HiveField(2)
  final String ownerName;

  @HiveField(3)
  final String mobileNumber;

  @HiveField(4)
  double walletBalance;

  @HiveField(5)
  final String qrCodeData;

  @HiveField(6)
  final DateTime createdAt;

  CustomerModel({
    required this.id,
    required this.shopName,
    required this.ownerName,
    required this.mobileNumber,
    required this.walletBalance,
    required this.qrCodeData,
    required this.createdAt,
  });

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'shopName': shopName,
      'ownerName': ownerName,
      'mobileNumber': mobileNumber,
      'walletBalance': walletBalance,
      'qrCodeData': qrCodeData,
      'createdAt': createdAt.toIso8601String(),
    };
  }

  factory CustomerModel.fromMap(Map<String, dynamic> map) {
    return CustomerModel(
      id: map['id'] ?? '',
      shopName: map['shopName'] ?? '',
      ownerName: map['ownerName'] ?? '',
      mobileNumber: map['mobileNumber'] ?? '',
      walletBalance: (map['walletBalance'] as num?)?.toDouble() ?? 0.0,
      qrCodeData: map['qrCodeData'] ?? '',
      createdAt: map['createdAt'] != null ? DateTime.parse(map['createdAt']) : DateTime.now(),
    );
  }

  CustomerModel copyWith({
    String? shopName,
    String? ownerName,
    String? mobileNumber,
    double? walletBalance,
  }) {
    return CustomerModel(
      id: id,
      shopName: shopName ?? this.shopName,
      ownerName: ownerName ?? this.ownerName,
      mobileNumber: mobileNumber ?? this.mobileNumber,
      walletBalance: walletBalance ?? this.walletBalance,
      qrCodeData: qrCodeData,
      createdAt: createdAt,
    );
  }
}
`
  },
  {
    path: 'lib/data/models/transaction_model.dart',
    language: 'dart',
    content: `import 'package:hive/hive.dart';

part 'transaction_model.g.dart';

@HiveType(typeId: 1)
enum TransactionType {
  @HiveField(0)
  recharge,
  
  @HiveField(1)
  order
}

@HiveType(typeId: 2)
class OrderItemModel extends HiveObject {
  @HiveField(0)
  final String teaId;

  @HiveField(1)
  final String teaName;

  @HiveField(2)
  final double price;

  @HiveField(3)
  final int quantity;

  OrderItemModel({
    required this.teaId,
    required this.teaName,
    required this.price,
    required this.quantity,
  });

  Map<String, dynamic> toMap() {
    return {
      'teaId': teaId,
      'teaName': teaName,
      'price': price,
      'quantity': quantity,
    };
  }

  factory OrderItemModel.fromMap(Map<String, dynamic> map) {
    return OrderItemModel(
      teaId: map['teaId'] ?? '',
      teaName: map['teaName'] ?? '',
      price: (map['price'] as num?)?.toDouble() ?? 0.0,
      quantity: map['quantity'] ?? 0,
    );
  }
}

@HiveType(typeId: 3)
class TransactionModel extends HiveObject {
  @HiveField(0)
  final String id;

  @HiveField(1)
  final String customerId;

  @HiveField(2)
  final String customerName;

  @HiveField(3)
  final String shopName;

  @HiveField(4)
  final TransactionType type;

  @HiveField(5)
  final double amount;

  @HiveField(6)
  final DateTime timestamp;

  @HiveField(7)
  final String details;

  @HiveField(8)
  final List<OrderItemModel>? items;

  @HiveField(9)
  final String paymentMode; // "CASH" or "WALLET"

  TransactionModel({
    required this.id,
    required this.customerId,
    required this.customerName,
    required this.shopName,
    required this.type,
    required this.amount,
    required this.timestamp,
    required this.details,
    this.items,
    this.paymentMode = "WALLET",
  });

  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'customerId': customerId,
      'customerName': customerName,
      'shopName': shopName,
      'type': type == TransactionType.recharge ? 'RECHARGE' : 'ORDER',
      'amount': amount,
      'timestamp': timestamp.toIso8601String(),
      'details': details,
      'items': items?.map((i) => i.toMap()).toList(),
      'paymentMode': paymentMode,
    };
  }

  factory TransactionModel.fromMap(Map<String, dynamic> map) {
    return TransactionModel(
      id: map['id'] ?? '',
      customerId: map['customerId'] ?? '',
      customerName: map['customerName'] ?? '',
      shopName: map['shopName'] ?? '',
      type: map['type'] == 'RECHARGE' ? TransactionType.recharge : TransactionType.order,
      amount: (map['amount'] as num?)?.toDouble() ?? 0.0,
      timestamp: map['timestamp'] != null ? DateTime.parse(map['timestamp']) : DateTime.now(),
      details: map['details'] ?? '',
      items: map['items'] != null
          ? (map['items'] as List).map((i) => OrderItemModel.fromMap(i)).toList()
          : null,
      paymentMode: map['paymentMode'] ?? 'WALLET',
    );
  }
}
`
  },
  {
    path: 'lib/data/repositories/wallet_repository.dart',
    language: 'dart',
    content: `import 'package:hive/hive.dart';
import '../models/customer_model.dart';
import '../models/transaction_model.dart';
import '../../../services/firebase_service.dart';

class WalletRepository {
  final Box<CustomerModel> customerBox;
  final Box<TransactionModel> transactionBox;
  final FirebaseService _firebaseService = FirebaseService();

  WalletRepository({
    required this.customerBox,
    required this.transactionBox,
  });

  List<CustomerModel> getAllCustomers() {
    return customerBox.values.toList();
  }

  CustomerModel? getCustomerById(String id) {
    try {
      return customerBox.values.firstWhere((c) => c.id == id);
    } catch (_) {
      return null;
    }
  }

  Future<void> addCustomer(CustomerModel customer) async {
    await customerBox.put(customer.id, customer);
    await _firebaseService.syncCustomerToCloud(customer);
  }

  Future<void> updateCustomer(CustomerModel customer) async {
    await customerBox.put(customer.id, customer);
    await _firebaseService.syncCustomerToCloud(customer);
  }

  List<TransactionModel> getAllTransactions() {
    final list = transactionBox.values.toList();
    list.sort((a, b) => b.timestamp.compareTo(a.timestamp));
    return list;
  }

  Future<void> saveTransaction(TransactionModel txn) async {
    await transactionBox.put(txn.id, txn);
    await _firebaseService.syncTransactionToCloud(txn);
  }

  // Generates next customer ID TD001, TD002, etc.
  String generateNextId() {
    final customers = getAllCustomers();
    if (customers.isEmpty) return 'TD001';
    
    int maxNum = 0;
    for (var c in customers) {
      final match = RegExp(r'TD(\d+)').firstMatch(c.id);
      if (match != null) {
        final num = int.tryParse(match.group(1) ?? '0') ?? 0;
        if (num > maxNum) maxNum = num;
      }
    }
    
    final nextNum = maxNum + 1;
    return 'TD\${nextNum.toString().padLeft(3, '0')}';
  }

  Future<void> syncWithCloud() async {
    if (!_firebaseService.isAvailable) return;
    try {
      final cloudCustomers = await _firebaseService.fetchCustomersFromCloud();
      for (var c in cloudCustomers) {
        await customerBox.put(c.id, c);
      }
      final cloudTxns = await _firebaseService.fetchTransactionsFromCloud();
      for (var t in cloudTxns) {
        await transactionBox.put(t.id, t);
      }
    } catch (e) {
      print("Error during cloud syncing: \$e");
    }
  }

  Future<void> seedSampleData() async {
    final sampleCustomers = [
      CustomerModel(
        id: 'TD001',
        shopName: 'Chai Sutta Bar',
        ownerName: 'Anand Kumar',
        mobileNumber: '9876543210',
        walletBalance: 750.0,
        qrCodeData: 'teadrop://customer/TD001',
        createdAt: DateTime.now().subtract(const Duration(days: 10)),
      ),
      CustomerModel(
        id: 'TD002',
        shopName: 'Sharma Ji Kitley',
        ownerName: 'Rajesh Sharma',
        mobileNumber: '9988776655',
        walletBalance: 35.0, // Low balance alert
        qrCodeData: 'teadrop://customer/TD002',
        createdAt: DateTime.now().subtract(const Duration(days: 8)),
      ),
      CustomerModel(
        id: 'TD003',
        shopName: 'Kullhad Point',
        ownerName: 'Vikram Singh',
        mobileNumber: '9123456789',
        walletBalance: 1200.0,
        qrCodeData: 'teadrop://customer/TD003',
        createdAt: DateTime.now().subtract(const Duration(days: 5)),
      ),
    ];

    for (var c in sampleCustomers) {
      await addCustomer(c);
    }

    final sampleTransactions = [
      TransactionModel(
        id: 'TXN-001',
        customerId: 'TD001',
        customerName: 'Anand Kumar',
        shopName: 'Chai Sutta Bar',
        type: TransactionType.recharge,
        amount: 1000.0,
        timestamp: DateTime.now().subtract(const Duration(days: 2)),
        details: 'Wallet recharge ₹1000',
        paymentMode: 'WALLET',
      ),
      TransactionModel(
        id: 'TXN-002',
        customerId: 'TD001',
        customerName: 'Anand Kumar',
        shopName: 'Chai Sutta Bar',
        type: TransactionType.order,
        amount: 250.0,
        timestamp: DateTime.now().subtract(const Duration(hours: 4)),
        details: 'Regular Tea x25',
        paymentMode: 'WALLET',
        items: [
          OrderItemModel(teaId: 'tea_reg', teaName: 'Regular Tea', price: 10.0, quantity: 25)
        ],
      ),
      TransactionModel(
        id: 'TXN-003',
        customerId: 'TD002',
        customerName: 'Rajesh Sharma',
        shopName: 'Sharma Ji Kitley',
        type: TransactionType.recharge,
        amount: 500.0,
        timestamp: DateTime.now().subtract(const Duration(days: 1)),
        details: 'Wallet recharge ₹500',
        paymentMode: 'CASH',
      ),
    ];

    for (var t in sampleTransactions) {
      await saveTransaction(t);
    }
  }
}

class AminPINManager {
  static const String _pinKey = "teadrop_admin_pin";
  static Future<String> getPin() async {
    final box = await Hive.openBox('settings');
    return box.get(_pinKey, defaultValue: "1234") as String;
  }
  static Future<void> savePin(String newPin) async {
    final box = await Hive.openBox('settings');
    await box.put(_pinKey, newPin);
  }
}
`
  },
  {
    path: 'lib/bloc/wallet_bloc.dart',
    language: 'dart',
    content: `import 'dart:io';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../data/models/customer_model.dart';
import '../data/models/transaction_model.dart';
import '../data/repositories/wallet_repository.dart';
import '../services/pdf_service.dart';
import '../services/excel_service.dart';

// Events
abstract class WalletEvent {}

class LoadInitialDataEvent extends WalletEvent {}

class SearchCustomerEvent extends WalletEvent {
  final String query;
  SearchCustomerEvent(this.query);
}

class RegisterCustomerEvent extends WalletEvent {
  final String shopName;
  final String ownerName;
  final String mobileNumber;
  RegisterCustomerEvent({
    required this.shopName,
    required this.ownerName,
    required this.mobileNumber,
  });
}

class RechargeWalletEvent extends WalletEvent {
  final String customerId;
  final double amount;
  final String mode; // "CASH" or "WALLET"
  RechargeWalletEvent(this.customerId, this.amount, {this.mode = "WALLET"});
}

class PlaceOrderEvent extends WalletEvent {
  final String customerId;
  final List<OrderItemModel> items;
  final String mode; // "CASH" or "WALLET"
  PlaceOrderEvent(this.customerId, this.items, {this.mode = "WALLET"});
}

class ExportPdfReportEvent extends WalletEvent {
  final bool isMonthly;
  ExportPdfReportEvent({this.isMonthly = false});
}

class ExportExcelReportEvent extends WalletEvent {
  final bool isMonthly;
  ExportExcelReportEvent({this.isMonthly = false});
}

// States
class WalletState {
  final List<CustomerModel> customers;
  final List<CustomerModel> searchResults;
  final List<TransactionModel> transactions;
  final bool isLoading;
  final String? errorMessage;
  final String? successMessage;
  final String? exportedFilePath;

  WalletState({
    this.customers = const [],
    this.searchResults = const [],
    this.transactions = const [],
    this.isLoading = false,
    this.errorMessage,
    this.successMessage,
    this.exportedFilePath,
  });

  WalletState copyWith({
    List<CustomerModel>? customers,
    List<CustomerModel>? searchResults,
    List<TransactionModel>? transactions,
    bool? isLoading,
    String? errorMessage,
    String? successMessage,
    String? exportedFilePath,
  }) {
    return WalletState(
      customers: customers ?? this.customers,
      searchResults: searchResults ?? this.searchResults,
      transactions: transactions ?? this.transactions,
      isLoading: isLoading ?? this.isLoading,
      errorMessage: errorMessage,
      successMessage: successMessage,
      exportedFilePath: exportedFilePath,
    );
  }

  // Analytics & Aggregates
  double get todaySales {
    final now = DateTime.now();
    return transactions
        .where((t) =>
            t.type == TransactionType.order &&
            t.timestamp.year == now.year &&
            t.timestamp.month == now.month &&
            t.timestamp.day == now.day)
        .fold(0.0, (sum, item) => sum + item.amount);
  }

  int get totalCupsSold {
    final now = DateTime.now();
    int cups = 0;
    for (var t in transactions) {
      if (t.type == TransactionType.order &&
          t.timestamp.year == now.year &&
          t.timestamp.month == now.month &&
          t.timestamp.day == now.day) {
        if (t.items != null) {
          for (var item in t.items!) {
            cups += item.quantity;
          }
        }
      }
    }
    return cups;
  }

  double get totalWalletCollection {
    return customers.fold(0.0, (sum, c) => sum + c.walletBalance);
  }

  List<CustomerModel> get lowBalanceCustomers {
    return customers.where((c) => c.walletBalance < 50.0).toList();
  }

  Map<String, int> get teaWiseBreakdownToday {
    final now = DateTime.now();
    final Map<String, int> breakdown = {};
    for (var t in transactions) {
      if (t.type == TransactionType.order &&
          t.timestamp.year == now.year &&
          t.timestamp.month == now.month &&
          t.timestamp.day == now.day) {
        if (t.items != null) {
          for (var item in t.items!) {
            breakdown[item.teaName] = (breakdown[item.teaName] ?? 0) + item.quantity;
          }
        }
      }
    }
    return breakdown;
  }

  Map<String, int> get teaWiseBreakdownMonthly {
    final now = DateTime.now();
    final Map<String, int> breakdown = {};
    for (var t in transactions) {
      if (t.type == TransactionType.order &&
          t.timestamp.year == now.year &&
          t.timestamp.month == now.month) {
        if (t.items != null) {
          for (var item in t.items!) {
            breakdown[item.teaName] = (breakdown[item.teaName] ?? 0) + item.quantity;
          }
        }
      }
    }
    return breakdown;
  }
}

// BLoC Implementation
class WalletBloc extends Bloc<WalletEvent, WalletState> {
  final WalletRepository repository;

  WalletBloc(this.repository) : super(WalletState()) {
    on<LoadInitialDataEvent>(_onLoadInitialData);
    on<SearchCustomerEvent>(_onSearchCustomer);
    on<RegisterCustomerEvent>(_onRegisterCustomer);
    on<RechargeWalletEvent>(_onRechargeWallet);
    on<PlaceOrderEvent>(_onPlaceOrder);
    on<ExportPdfReportEvent>(_onExportPdfReport);
    on<ExportExcelReportEvent>(_onExportExcelReport);
  }

  void _onLoadInitialData(LoadInitialDataEvent event, Emitter<WalletState> emit) {
    final customers = repository.getAllCustomers();
    final txns = repository.getAllTransactions();
    emit(state.copyWith(
      customers: customers,
      searchResults: customers,
      transactions: txns,
    ));
  }

  void _onSearchCustomer(SearchCustomerEvent event, Emitter<WalletState> emit) {
    if (event.query.isEmpty) {
      emit(state.copyWith(searchResults: state.customers));
      return;
    }
    final q = event.query.toLowerCase();
    final filtered = state.customers.where((c) {
      return c.shopName.toLowerCase().contains(q) ||
          c.ownerName.toLowerCase().contains(q) ||
          c.id.toLowerCase().contains(q) ||
          c.mobileNumber.contains(q);
    }).toList();
    emit(state.copyWith(searchResults: filtered));
  }

  Future<void> _onRegisterCustomer(RegisterCustomerEvent event, Emitter<WalletState> emit) async {
    emit(state.copyWith(isLoading: true));
    try {
      final nextId = repository.generateNextId();
      final customer = CustomerModel(
        id: nextId,
        shopName: event.shopName,
        ownerName: event.ownerName,
        mobileNumber: event.mobileNumber,
        walletBalance: 0.0,
        qrCodeData: 'teadrop://customer/\$nextId',
        createdAt: DateTime.now(),
      );

      await repository.addCustomer(customer);
      final customers = repository.getAllCustomers();

      emit(state.copyWith(
        isLoading: false,
        customers: customers,
        searchResults: customers,
        successMessage: 'Shop \${event.shopName} (ID: \$nextId) Registered Successfully!',
      ));
    } catch (e) {
      emit(state.copyWith(isLoading: false, errorMessage: 'Registration failed'));
    }
  }

  Future<void> _onRechargeWallet(RechargeWalletEvent event, Emitter<WalletState> emit) async {
    emit(state.copyWith(isLoading: true));
    try {
      final customer = repository.getCustomerById(event.customerId);
      if (customer == null) {
        emit(state.copyWith(isLoading: false, errorMessage: 'Customer not found'));
        return;
      }

      final double oldBalance = customer.walletBalance;
      final double newBalance = oldBalance + event.amount;
      customer.walletBalance = newBalance;
      await repository.updateCustomer(customer);

      final txn = TransactionModel(
        id: 'TXN-\${DateTime.now().millisecondsSinceEpoch}',
        customerId: customer.id,
        customerName: customer.ownerName,
        shopName: customer.shopName,
        type: TransactionType.recharge,
        amount: event.amount,
        timestamp: DateTime.now(),
        details: 'Wallet recharged ₹\${event.amount.toStringAsFixed(0)} (Bal: ₹\${newBalance.toStringAsFixed(0)})',
        paymentMode: event.mode,
      );

      await repository.saveTransaction(txn);
      final customers = repository.getAllCustomers();
      final txns = repository.getAllTransactions();

      emit(state.copyWith(
        isLoading: false,
        customers: customers,
        searchResults: customers,
        transactions: txns,
        successMessage: '₹\${event.amount.toStringAsFixed(0)} Recharged successfully for \${customer.shopName}!',
      ));
    } catch (e) {
      emit(state.copyWith(isLoading: false, errorMessage: 'Recharge failed'));
    }
  }

  Future<void> _onPlaceOrder(PlaceOrderEvent event, Emitter<WalletState> emit) async {
    emit(state.copyWith(isLoading: true));
    try {
      final customer = repository.getCustomerById(event.customerId);
      if (customer == null) {
        emit(state.copyWith(isLoading: false, errorMessage: 'Customer not found'));
        return;
      }

      final totalCost = event.items.fold(0.0, (sum, item) => sum + (item.price * item.quantity));

      if (event.mode == "WALLET") {
        if (customer.walletBalance < totalCost) {
          emit(state.copyWith(
            isLoading: false,
            errorMessage: 'Insufficient Wallet Balance! Required: ₹\${totalCost.toStringAsFixed(0)}, Available: ₹\${customer.walletBalance.toStringAsFixed(0)}',
          ));
          return;
        }
        customer.walletBalance -= totalCost;
        await repository.updateCustomer(customer);
      }

      final details = event.items.map((i) => '\${i.teaName} x\${i.quantity}').join(', ') + 
          (event.mode == "CASH" ? " [Cash Payment]" : " [Wallet Debit]");

      final txn = TransactionModel(
        id: 'TXN-\${DateTime.now().millisecondsSinceEpoch}',
        customerId: customer.id,
        customerName: customer.ownerName,
        shopName: customer.shopName,
        type: TransactionType.order,
        amount: totalCost,
        timestamp: DateTime.now(),
        details: details,
        items: event.items,
        paymentMode: event.mode,
      );

      await repository.saveTransaction(txn);
      final customers = repository.getAllCustomers();
      final txns = repository.getAllTransactions();

      emit(state.copyWith(
        isLoading: false,
        customers: customers,
        searchResults: customers,
        transactions: txns,
        successMessage: event.mode == "CASH"
            ? 'Cash Order of ₹\${totalCost.toStringAsFixed(0)} processed successfully!'
            : 'Order of ₹\${totalCost.toStringAsFixed(0)} placed! Wallet Balance: ₹\${customer.walletBalance.toStringAsFixed(0)}',
      ));
    } catch (e) {
      emit(state.copyWith(isLoading: false, errorMessage: 'Order placement failed'));
    }
  }

  Future<void> _onExportPdfReport(ExportPdfReportEvent event, Emitter<WalletState> emit) async {
    emit(state.copyWith(isLoading: true));
    try {
      final now = DateTime.now();
      final filteredTxns = state.transactions.where((t) {
        if (event.isMonthly) {
          return t.timestamp.year == now.year && t.timestamp.month == now.month;
        } else {
          return t.timestamp.year == now.year && t.timestamp.month == now.month && t.timestamp.day == now.day;
        }
      }).toList();

      final title = event.isMonthly ? "Monthly Business Report (\${now.year}-\${now.month})" : "Daily Ledger Report (\${now.year}-\${now.month}-\${now.day})";
      final file = await PdfService.generateReportPdf(filteredTxns, title);

      emit(state.copyWith(
        isLoading: false,
        exportedFilePath: file.path,
        successMessage: 'PDF Report exported successfully to temporary directory!',
      ));
    } catch (e) {
      emit(state.copyWith(isLoading: false, errorMessage: 'Failed to export PDF: \$e'));
    }
  }

  Future<void> _onExportExcelReport(ExportExcelReportEvent event, Emitter<WalletState> emit) async {
    emit(state.copyWith(isLoading: true));
    try {
      final now = DateTime.now();
      final filteredTxns = state.transactions.where((t) {
        if (event.isMonthly) {
          return t.timestamp.year == now.year && t.timestamp.month == now.month;
        } else {
          return t.timestamp.year == now.year && t.timestamp.month == now.month && t.timestamp.day == now.day;
        }
      }).toList();

      final sheetName = event.isMonthly ? "Monthly Ledger" : "Daily Ledger";
      final file = await ExcelService.exportTransactionsToExcel(filteredTxns, sheetName);

      emit(state.copyWith(
        isLoading: false,
        exportedFilePath: file.path,
        successMessage: 'Excel Sheet exported successfully to temporary directory!',
      ));
    } catch (e) {
      emit(state.copyWith(isLoading: false, errorMessage: 'Failed to export Excel: \$e'));
    }
  }
}
`
  },
  {
    path: 'lib/views/login_screen.dart',
    language: 'dart',
    content: `import 'package:flutter/material.dart';
import '../data/repositories/wallet_repository.dart';
import 'dashboard_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  String _pin = "";
  String _errorMessage = "";

  void _handleNumberPress(String number) {
    setState(() {
      _errorMessage = "";
      if (_pin.length < 4) {
        _pin += number;
      }
    });

    if (_pin.length == 4) {
      _verifyPin();
    }
  }

  void _handleDelete() {
    setState(() {
      _errorMessage = "";
      if (_pin.isNotEmpty) {
        _pin = _pin.substring(0, _pin.length - 1);
      }
    });
  }

  Future<void> _verifyPin() async {
    final expectedPin = await AminPINManager.getPin();
    if (_pin == expectedPin) {
      if (mounted) {
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (context) => const DashboardScreen()),
        );
      }
    } else {
      setState(() {
        _pin = "";
        _errorMessage = "Invalid Admin PIN! Access Denied.";
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 16.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Spacer(),
              // Icon & Title
              Container(
                width: 70,
                height: 70,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [Color(0xFFD97706), Color(0xFF92400E)],
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                  ),
                  borderRadius: BorderRadius.circular(20),
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFFF59E0B).withOpacity(0.2),
                      blurRadius: 15,
                      offset: const Offset(0, 5),
                    )
                  ],
                ),
                child: const Icon(Icons.local_cafe, size: 36, color: Colors.white),
              ),
              const SizedBox(height: 20),
              const Text(
                "TEADROP TERMINAL",
                style: TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.bold,
                  letterSpacing: 1.5,
                  color: Colors.white,
                ),
              ),
              const SizedBox(height: 8),
              const Text(
                "Enter Admin PIN to Unlock System",
                style: TextStyle(fontSize: 13, color: Colors.grey),
              ),
              const SizedBox(height: 40),

              // Pin Circles
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(4, (index) {
                  return Container(
                    margin: const EdgeInsets.symmetric(horizontal: 10),
                    width: 16,
                    height: 16,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(color: const Color(0xFFD97706), width: 2),
                      color: _pin.length > index ? const Color(0xFFD97706) : Colors.transparent,
                    ),
                  );
                }),
              ),

              const SizedBox(height: 20),
              if (_errorMessage.isNotEmpty)
                Text(
                  _errorMessage,
                  style: const TextStyle(color: Colors.redAccent, fontSize: 12, fontWeight: FontWeight.bold),
                ),
              const Spacer(),

              // Custom Keyboard
              _buildKeyboard(),
              const SizedBox(height: 20),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildKeyboard() {
    return Column(
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
          children: ["1", "2", "3"].map((n) => _buildKeyboardButton(n)).toList(),
        ),
        const SizedBox(height: 12),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
          children: ["4", "5", "6"].map((n) => _buildKeyboardButton(n)).toList(),
        ),
        const SizedBox(height: 12),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
          children: ["7", "8", "9"].map((n) => _buildKeyboardButton(n)).toList(),
        ),
        const SizedBox(height: 12),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
          children: [
            _buildKeyboardButton("X", isAction: true, onTap: _handleDelete),
            _buildKeyboardButton("0"),
            _buildKeyboardButton("C", isAction: true, onTap: () => setState(() => _pin = "")),
          ],
        ),
      ],
    );
  }

  Widget _buildKeyboardButton(String label, {bool isAction = false, VoidCallback? onTap}) {
    return GestureDetector(
      onTap: onTap ?? () => _handleNumberPress(label),
      child: Container(
        width: 70,
        height: 70,
        decoration: BoxDecoration(
          color: const Color(0xFF18181B),
          shape: BoxShape.circle,
          border: Border.all(color: const Color(0xFF27272A)),
        ),
        child: Center(
          child: isAction
              ? Icon(
                  label == "X" ? Icons.backspace : Icons.clear_all,
                  color: label == "X" ? Colors.redAccent : Colors.grey,
                  size: 20,
                )
              : Text(
                  label,
                  style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: Colors.white),
                ),
        ),
      ),
    );
  }
}
`
  },
  {
    path: 'lib/views/dashboard_screen.dart',
    language: 'dart',
    content: `import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/wallet_bloc.dart';
import 'customer_list_screen.dart';
import 'reports_screen.dart';
import 'qr_scanner_screen.dart';
import 'login_screen.dart';
import '../data/repositories/wallet_repository.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  int _currentIndex = 0;

  final List<Widget> _screens = [
    const DashboardHomeView(),
    const CustomerListScreen(),
    const ReportsScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      drawer: const AdminDrawer(),
      body: _screens[_currentIndex],
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentIndex,
        onDestinationSelected: (index) {
          setState(() {
            _currentIndex = index;
          });
        },
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.dashboard_outlined),
            selectedIcon: Icon(Icons.dashboard),
            label: "Dashboard",
          ),
          NavigationDestination(
            icon: Icon(Icons.storefront_outlined),
            selectedIcon: Icon(Icons.storefront),
            label: "Shops",
          ),
          NavigationDestination(
            icon: Icon(Icons.analytics_outlined),
            selectedIcon: Icon(Icons.analytics),
            label: "Reports",
          ),
        ],
      ),
    );
  }
}

class DashboardHomeView extends StatelessWidget {
  const DashboardHomeView({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text("TeaDrop Admin Portal", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        centerTitle: true,
      ),
      body: BlocConsumer<WalletBloc, WalletState>(
        listener: (context, state) {
          if (state.successMessage != null) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text(state.successMessage!), backgroundColor: Colors.emerald),
            );
          }
          if (state.errorMessage != null) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text(state.errorMessage!), backgroundColor: Colors.red),
            );
          }
        },
        builder: (context, state) {
          return SingleChildScrollView(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Quick QR Scan CTA
                GestureDetector(
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (context) => const QrScannerScreen(isOrderMode: true),
                      ),
                    );
                  },
                  child: Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(vertical: 20, horizontal: 16),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFFD97706), Color(0xFFB45309)],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: const Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.qr_code_scanner, size: 28, color: Colors.white),
                        SizedBox(width: 12),
                        Text(
                          "SCAN QR TO BILL TEA",
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                            letterSpacing: 1.1,
                            color: Colors.white,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 24),

                // Stats Section Header
                const Text(
                  "TODAY'S SUPPLY SUMMARY",
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.bold,
                    letterSpacing: 1.2,
                    color: Colors.grey,
                  ),
                ),
                const SizedBox(height: 12),

                // Stat Cards Grid
                GridView.count(
                  crossAxisCount: 2,
                  crossAxisSpacing: 12,
                  mainAxisSpacing: 12,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  childAspectRatio: 1.4,
                  children: [
                    _buildStatCard(
                      context,
                      "Today's Sales",
                      "₹\${state.todaySales.toStringAsFixed(0)}",
                      Icons.currency_rupee,
                      const Color(0xFFD97706),
                    ),
                    _buildStatCard(
                      context,
                      "Cups Dispatched",
                      "\${state.totalCupsSold} Cups",
                      Icons.local_cafe,
                      const Color(0xFF845EC2),
                    ),
                    _buildStatCard(
                      context,
                      "Total Deposits",
                      "₹\${state.totalWalletCollection.toStringAsFixed(0)}",
                      Icons.wallet,
                      const Color(0xFF10B981),
                    ),
                    _buildStatCard(
                      context,
                      "Low Bal. Shops",
                      "\${state.lowBalanceCustomers.length} Shops",
                      Icons.warning_amber,
                      Colors.redAccent,
                    ),
                  ],
                ),
                const SizedBox(height: 24),

                // Low Balance Warning Alerts Section
                if (state.lowBalanceCustomers.isNotEmpty) ...[
                  Row(
                    children: [
                      const Icon(Icons.warning, color: Colors.redAccent, size: 18),
                      const SizedBox(width: 8),
                      Text(
                        "LOW BALANCE ALERTS (< ₹50)",
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.bold,
                          letterSpacing: 1.1,
                          color: Colors.red.shade400,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  ListView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: state.lowBalanceCustomers.length,
                    itemBuilder: (context, index) {
                      final customer = state.lowBalanceCustomers[index];
                      return Container(
                        margin: const EdgeInsets.only(bottom: 8),
                        decoration: BoxDecoration(
                          color: Colors.redAccent.withOpacity(0.08),
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: Colors.redAccent.withOpacity(0.15)),
                        ),
                        child: ListTile(
                          title: Text(customer.shopName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                          subtitle: Text("ID: \${customer.id} • \${customer.ownerName}", style: const TextStyle(fontSize: 11, color: Colors.grey)),
                          trailing: Text(
                            "₹\${customer.walletBalance.toStringAsFixed(0)}",
                            style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.redAccent, fontSize: 14),
                          ),
                        ),
                      );
                    },
                  ),
                ] else ...[
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: const Color(0xFF10B981).withOpacity(0.05),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: const Color(0xFF10B981).withOpacity(0.15)),
                    ),
                    child: const Row(
                      children: [
                        Icon(Icons.check_circle_outline, color: Color(0xFF10B981), size: 20),
                        SizedBox(width: 12),
                        Text(
                          "All customer wallets are in good standing!",
                          style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF10B981)),
                        ),
                      ],
                    ),
                  ),
                ],
                const SizedBox(height: 20),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildStatCard(BuildContext context, String title, String val, IconData icon, Color color) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12.0),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.between,
              children: [
                Text(title, style: const TextStyle(fontSize: 11, color: Colors.grey, fontWeight: FontWeight.bold)),
                Icon(icon, color: color, size: 18),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              val,
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white),
            ),
          ],
        ),
      ),
    );
  }
}

class AdminDrawer extends StatelessWidget {
  const AdminDrawer({super.key});

  @override
  Widget build(BuildContext context) {
    return Drawer(
      child: Container(
        color: const Color(0xFF09090B),
        child: Column(
          children: [
            const UserAccountsDrawerHeader(
              decoration: BoxDecoration(color: Color(0xFF18181B)),
              currentAccountPicture: CircleAvatar(
                backgroundColor: Color(0xFFD97706),
                child: Icon(Icons.person, color: Colors.white, size: 30),
              ),
              accountName: Text("TeaDrop Terminal Admin", style: TextStyle(fontWeight: FontWeight.bold)),
              accountEmail: Text("Secure PIN Protected Mode"),
            ),
            ListTile(
              leading: const Icon(Icons.lock_open, color: Colors.orange),
              title: const Text("Change Admin PIN", style: TextStyle(fontSize: 13, color: Colors.white)),
              onTap: () {
                Navigator.of(context).pop();
                _showChangePinDialog(context);
              },
            ),
            const Spacer(),
            const Divider(),
            ListTile(
              leading: const Icon(Icons.logout, color: Colors.redAccent),
              title: const Text("Lock Terminal", style: TextStyle(fontSize: 13, color: Colors.redAccent, fontWeight: FontWeight.bold)),
              onTap: () {
                Navigator.of(context).pushReplacement(
                  MaterialPageRoute(builder: (context) => const LoginScreen()),
                );
              },
            ),
            const SizedBox(height: 20),
          ],
        ),
      ),
    );
  }

  void _showChangePinDialog(BuildContext context) {
    final currentController = TextEditingController();
    final newController = TextEditingController();
    final confirmController = TextEditingController();
    final formKey = GlobalKey<FormState>();

    showDialog(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text("Change Admin PIN"),
          content: Form(
            key: formKey,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  TextFormField(
                    controller: currentController,
                    obscureText: true,
                    maxLength: 4,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: "Current 4-Digit PIN"),
                    validator: (v) => v!.length != 4 ? "Must be 4 digits" : null,
                  ),
                  TextFormField(
                    controller: newController,
                    obscureText: true,
                    maxLength: 4,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: "New 4-Digit PIN"),
                    validator: (v) => v!.length != 4 ? "Must be 4 digits" : null,
                  ),
                  TextFormField(
                    controller: confirmController,
                    obscureText: true,
                    maxLength: 4,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: "Confirm New PIN"),
                    validator: (v) => v!.length != 4 ? "Must be 4 digits" : null,
                  ),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text("Cancel"),
            ),
            ElevatedButton(
              onPressed: () async {
                if (formKey.currentState!.validate()) {
                  final savedPin = await AminPINManager.getPin();
                  if (currentController.text != savedPin) {
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text("Incorrect current PIN!"), backgroundColor: Colors.red),
                      );
                    }
                    return;
                  }
                  if (newController.text != confirmController.text) {
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text("New PINs do not match!"), backgroundColor: Colors.red),
                      );
                    }
                    return;
                  }
                  await AminPINManager.savePin(newController.text);
                  if (context.mounted) {
                    Navigator.of(context).pop();
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text("Admin PIN changed successfully!"), backgroundColor: Colors.emerald),
                    );
                  }
                }
              },
              child: const Text("Save"),
            ),
          ],
        );
      },
    );
  }
}
`
  },
  {
    path: 'lib/views/customer_list_screen.dart',
    language: 'dart',
    content: `import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/wallet_bloc.dart';
import 'customer_detail_screen.dart';

class CustomerListScreen extends StatefulWidget {
  const CustomerListScreen({super.key});

  @override
  State<CustomerListScreen> createState() => _CustomerListScreenState();
}

class _CustomerListScreenState extends State<CustomerListScreen> {
  final TextEditingController _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _searchController.addListener(_onSearchChanged);
  }

  @override
  void dispose() {
    _searchController.removeListener(_onSearchChanged);
    _searchController.dispose();
    super.dispose();
  }

  void _onSearchChanged() {
    context.read<WalletBloc>().add(SearchCustomerEvent(_searchController.text));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text("Customer & Shop Database", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        actions: [
          IconButton(
            icon: const Icon(Icons.add_business, color: Color(0xFFD97706)),
            onPressed: () => _showAddCustomerBottomSheet(context),
            tooltip: "Register New Shop",
          )
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          children: [
            // Search Input
            TextField(
              controller: _searchController,
              decoration: InputDecoration(
                hintText: "Search by Shop Name, Owner, ID, or Mobile...",
                hintStyle: const TextStyle(fontSize: 12, color: Colors.grey),
                prefixIcon: const Icon(Icons.search, color: Colors.grey),
                suffixIcon: _searchController.text.isNotEmpty
                    ? IconButton(
                        icon: const Icon(Icons.clear, color: Colors.grey),
                        onPressed: () => _searchController.clear(),
                      )
                    : null,
                filled: true,
                fillColor: const Color(0xFF18181B),
                contentPadding: const EdgeInsets.symmetric(vertical: 12),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(16),
                  borderSide: BorderSide.none,
                ),
              ),
            ),
            const SizedBox(height: 16),

            // Shops List Section
            Expanded(
              child: BlocBuilder<WalletBloc, WalletState>(
                builder: (context, state) {
                  final list = state.searchResults;
                  if (list.isEmpty) {
                    return const Center(
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(Icons.store_mall_directory_outlined, size: 48, color: Colors.grey),
                          SizedBox(height: 12),
                          Text(
                            "No matched tea shops found.",
                            style: TextStyle(color: Colors.grey, fontSize: 13),
                          ),
                        ],
                      ),
                    );
                  }

                  return ListView.builder(
                    itemCount: list.length,
                    itemBuilder: (context, index) {
                      final customer = list[index];
                      final isLow = customer.walletBalance < 50;
                      return Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        decoration: BoxDecoration(
                          color: const Color(0xFF18181B),
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(
                            color: isLow
                                ? Colors.redAccent.withOpacity(0.2)
                                : const Color(0xFF27272A),
                          ),
                        ),
                        child: ListTile(
                          onTap: () {
                            Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (context) => CustomerDetailScreen(customer: customer),
                              ),
                            );
                          },
                          leading: CircleAvatar(
                            backgroundColor: isLow
                                ? Colors.redAccent.withOpacity(0.15)
                                : const Color(0xFFD97706).withOpacity(0.15),
                            child: Icon(
                              Icons.storefront,
                              color: isLow ? Colors.redAccent : const Color(0xFFD97706),
                            ),
                          ),
                          title: Text(
                            customer.shopName,
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                          ),
                          subtitle: Text(
                            "ID: \${customer.id} • \${customer.ownerName}",
                            style: const TextStyle(fontSize: 11, color: Colors.grey),
                          ),
                          trailing: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Text(
                                "₹\${customer.walletBalance.toStringAsFixed(0)}",
                                style: TextStyle(
                                  fontSize: 15,
                                  fontWeight: FontWeight.bold,
                                  color: isLow ? Colors.redAccent : const Color(0xFF10B981),
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                isLow ? "LOW BAL" : "ACTIVE",
                                style: TextStyle(
                                  fontSize: 8,
                                  fontWeight: FontWeight.bold,
                                  color: isLow ? Colors.redAccent : Colors.grey,
                                ),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _showAddCustomerBottomSheet(BuildContext context) {
    final formKey = GlobalKey<FormState>();
    final shopNameController = TextEditingController();
    final ownerNameController = TextEditingController();
    final mobileController = TextEditingController();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: const Color(0xFF18181B),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (context) {
        return Padding(
          padding: EdgeInsets.only(
            top: 20,
            left: 20,
            right: 20,
            bottom: MediaQuery.of(context).viewInsets.bottom + 20,
          ),
          child: Form(
            key: formKey,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    "REGISTER NEW SHOP",
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.white, letterSpacing: 1),
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    "Assign a secure wallet member account",
                    style: TextStyle(fontSize: 11, color: Colors.grey),
                  ),
                  const SizedBox(height: 20),
                  TextFormField(
                    controller: shopNameController,
                    decoration: const InputDecoration(
                      labelText: "Shop Name (e.g. Chai Sutta)",
                      labelStyle: TextStyle(fontSize: 12),
                    ),
                    validator: (v) => v!.isEmpty ? "Required field" : null,
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: ownerNameController,
                    decoration: const InputDecoration(
                      labelText: "Owner Full Name",
                      labelStyle: TextStyle(fontSize: 12),
                    ),
                    validator: (v) => v!.isEmpty ? "Required field" : null,
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: mobileController,
                    keyboardType: TextInputType.phone,
                    decoration: const InputDecoration(
                      labelText: "Contact Mobile Number",
                      labelStyle: TextStyle(fontSize: 12),
                    ),
                    validator: (v) => v!.isEmpty ? "Required field" : null,
                  ),
                  const SizedBox(height: 24),
                  SizedBox(
                    width: double.infinity,
                    height: 46,
                    child: ElevatedButton(
                      onPressed: () {
                        if (formKey.currentState!.validate()) {
                          context.read<WalletBloc>().add(
                                RegisterCustomerEvent(
                                  shopName: shopNameController.text,
                                  ownerName: ownerNameController.text,
                                  mobileNumber: mobileController.text,
                                ),
                              );
                          Navigator.of(context).pop();
                        }
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFFD97706),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                      ),
                      child: const Text(
                        "SUBMIT REGISTRATION",
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Colors.white),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}
`
  },
  {
    path: 'lib/views/customer_detail_screen.dart',
    language: 'dart',
    content: `import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:qr_flutter/qr_flutter.dart';
import '../data/models/customer_model.dart';
import '../data/models/transaction_model.dart';
import '../bloc/wallet_bloc.dart';
import 'order_placement_screen.dart';

class CustomerDetailScreen extends StatelessWidget {
  final CustomerModel customer;

  const CustomerDetailScreen({super.key, required this.customer});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(customer.shopName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
      ),
      body: BlocBuilder<WalletBloc, WalletState>(
        builder: (context, state) {
          // Retrieve refreshed customer info
          final refCustomer = state.customers.firstWhere((c) => c.id == customer.id, orElse: () => customer);
          final filteredTxns = state.transactions.where((t) => t.customerId == refCustomer.id).toList();

          return SingleChildScrollView(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Shop Dossier Card
                _buildDossierCard(refCustomer),
                const SizedBox(height: 24),

                // Balance & Quick Operations Block
                _buildBalanceBlock(context, refCustomer),
                const SizedBox(height: 24),

                // Specific Ledger Title
                const Text(
                  "SHOP ACTIVITY LEDGER",
                  style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, letterSpacing: 1.2, color: Colors.grey),
                ),
                const SizedBox(height: 12),

                // Specific Ledger List
                if (filteredTxns.isEmpty)
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(24),
                    decoration: BoxDecoration(
                      color: const Color(0xFF18181B),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: const Color(0xFF27272A)),
                    ),
                    child: const Center(
                      child: Text(
                        "No transaction ledger records found for this shop.",
                        style: TextStyle(color: Colors.grey, fontSize: 12, italic: true),
                      ),
                    ),
                  )
                else
                  ListView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: filteredTxns.length,
                    itemBuilder: (context, index) {
                      final txn = filteredTxns[index];
                      final isRecharge = txn.type == TransactionType.recharge;
                      final isCash = txn.paymentMode == 'CASH';

                      return Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(0xFF18181B),
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: const Color(0xFF27272A)),
                        ),
                        child: Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, py: 4),
                              decoration: BoxDecoration(
                                color: isRecharge
                                    ? Colors.emerald.withOpacity(0.12)
                                    : isCash
                                        ? Colors.blue.withOpacity(0.12)
                                        : Colors.orange.withOpacity(0.12),
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Text(
                                isRecharge ? "RECHARGE" : isCash ? "CASH" : "WALLET",
                                style: TextStyle(
                                  fontSize: 8,
                                  fontWeight: FontWeight.bold,
                                  color: isRecharge
                                      ? Colors.emerald
                                      : isCash
                                          ? Colors.blue
                                          : Colors.orange,
                                ),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    txn.details,
                                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Colors.white),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    txn.timestamp.toLocal().toString().split('.')[0],
                                    style: const TextStyle(fontSize: 10, color: Colors.grey),
                                  ),
                                ],
                              ),
                            ),
                            Text(
                              isRecharge
                                  ? "+₹\${txn.amount.toStringAsFixed(0)}"
                                  : "-₹\${txn.amount.toStringAsFixed(0)}",
                              style: TextStyle(
                                fontWeight: FontWeight.bold,
                                fontSize: 14,
                                color: isRecharge ? Colors.emerald : Colors.redAccent,
                              ),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildDossierCard(CustomerModel refCustomer) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF18181B),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFF27272A)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // QR Code Display
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
            ),
            child: QrImageView(
              data: refCustomer.qrCodeData,
              version: QrVersions.auto,
              size: 90.0,
              gapless: false,
            ),
          ),
          const SizedBox(width: 16),
          // Metadata Details
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  refCustomer.shopName,
                  style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.white),
                ),
                const SizedBox(height: 6),
                _buildDossierRow(Icons.person, refCustomer.ownerName),
                const SizedBox(height: 4),
                _buildDossierRow(Icons.phone, refCustomer.mobileNumber),
                const SizedBox(height: 4),
                _buildDossierRow(Icons.pin, "MEMBER ID: \${refCustomer.id}"),
              ],
            ),
          )
        ],
      ),
    );
  }

  Widget _buildDossierRow(IconData icon, String text) {
    return Row(
      children: [
        Icon(icon, size: 12, color: Colors.grey),
        const SizedBox(width: 6),
        Expanded(
          child: Text(
            text,
            style: const TextStyle(fontSize: 11, color: Colors.grey),
            overflow: TextOverflow.ellipsis,
          ),
        ),
      ],
    );
  }

  Widget _buildBalanceBlock(BuildContext context, CustomerModel refCustomer) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF18181B),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFF27272A)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text("TOTAL WALLET BALANCE", style: TextStyle(fontSize: 11, color: Colors.grey, fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                "₹\${refCustomer.walletBalance.toStringAsFixed(2)}",
                style: TextStyle(
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                  color: refCustomer.walletBalance < 50 ? Colors.redAccent : const Color(0xFF10B981),
                ),
              ),
              ElevatedButton.icon(
                onPressed: () => _showRechargeDialog(context, refCustomer),
                icon: const Icon(Icons.add, size: 16, color: Colors.white),
                label: const Text("Recharge", style: TextStyle(fontSize: 12, color: Colors.white)),
                style: ElevatedButton.styleFrom(
                  backgroundColor: const Color(0xFF10B981),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
              )
            ],
          ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            height: 40,
            child: ElevatedButton.icon(
              onPressed: () {
                Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (context) => OrderPlacementScreen(customer: refCustomer),
                  ),
                );
              },
              icon: const Icon(Icons.shopping_bag_outlined, size: 16, color: Colors.white),
              label: const Text("Place Direct Tea Order", style: TextStyle(fontSize: 12, color: Colors.white, fontWeight: FontWeight.bold)),
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFFD97706),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
          )
        ],
      ),
    );
  }

  void _showRechargeDialog(BuildContext context, CustomerModel refCustomer) {
    final amountController = TextEditingController();
    final formKey = GlobalKey<FormState>();

    showDialog(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Text("Recharge Shop Wallet"),
          content: Form(
            key: formKey,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  "Recharging account for \${refCustomer.shopName}",
                  style: const TextStyle(fontSize: 11, color: Colors.grey),
                ),
                const SizedBox(height: 16),
                TextFormField(
                  controller: amountController,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(
                    labelText: "Recharge Amount (₹)",
                    hintText: "Enter amount to credit",
                  ),
                  validator: (v) {
                    if (v!.isEmpty) return "Amount is required";
                    final val = double.tryParse(v);
                    if (val == null || val <= 0) return "Enter a valid positive number";
                    return null;
                  },
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text("Cancel"),
            ),
            ElevatedButton(
              onPressed: () {
                if (formKey.currentState!.validate()) {
                  final amt = double.parse(amountController.text);
                  context.read<WalletBloc>().add(RechargeWalletEvent(refCustomer.id, amt, mode: "WALLET"));
                  Navigator.of(context).pop();
                }
              },
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF10B981)),
              child: const Text("Credit Account"),
            ),
          ],
        );
      },
    );
  }
}
`
  },
  {
    path: 'lib/views/order_placement_screen.dart',
    language: 'dart',
    content: `import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../data/models/customer_model.dart';
import '../data/models/transaction_model.dart';
import '../bloc/wallet_bloc.dart';

class OrderPlacementScreen extends StatefulWidget {
  final CustomerModel customer;

  const OrderPlacementScreen({super.key, required this.customer});

  @override
  State<OrderPlacementScreen> createState() => _OrderPlacementScreenState();
}

class _OrderPlacementScreenState extends State<OrderPlacementScreen> {
  String _paymentMode = "WALLET"; // "WALLET" or "CASH"

  // Standard tea menu item template
  final List<Map<String, dynamic>> _menu = [
    {"id": "tea_reg", "name": "Regular Tea", "price": 10.0, "qty": 0},
    {"id": "tea_masala", "name": "Masala Tea", "price": 12.0, "qty": 0},
    {"id": "tea_cardamom", "name": "Cardamom Tea", "price": 15.0, "qty": 0},
    {"id": "tea_ginger", "name": "Ginger Tea", "price": 15.0, "qty": 0},
    {"id": "tea_mint", "name": "Mint Tea", "price": 15.0, "qty": 0},
    {"id": "snack_samosa", "name": "Samosa", "price": 15.0, "qty": 0},
    {"id": "snack_biscuit", "name": "Biscuit Packet", "price": 5.0, "qty": 0},
  ];

  double get _totalPrice {
    return _menu.fold(0.0, (sum, item) => sum + (item["price"] * item["qty"]));
  }

  int get _totalCount {
    return _menu.fold(0, (sum, item) => sum + (item["qty"] as int));
  }

  void _incrementQty(int index) {
    setState(() {
      _menu[index]["qty"]++;
    });
  }

  void _decrementQty(int index) {
    if (_menu[index]["qty"] > 0) {
      setState(() {
        _menu[index]["qty"]--;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text("New Order Billing", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
      ),
      body: BlocBuilder<WalletBloc, WalletState>(
        builder: (context, state) {
          // Get dynamic balance sync
          final refCustomer = state.customers.firstWhere((c) => c.id == widget.customer.id, orElse: () => widget.customer);

          return Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Top Shop Summary Info Row
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: const Color(0xFF18181B),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: const Color(0xFF27272A)),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(refCustomer.shopName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                          Text("Owner: \${refCustomer.ownerName} • ID: \${refCustomer.id}", style: const TextStyle(fontSize: 11, color: Colors.grey)),
                        ],
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          const Text("WALLET BALANCE", style: TextStyle(fontSize: 9, color: Colors.grey, fontWeight: FontWeight.bold)),
                          Text(
                            "₹\${refCustomer.walletBalance.toStringAsFixed(2)}",
                            style: TextStyle(
                              fontSize: 14,
                              fontWeight: FontWeight.bold,
                              color: refCustomer.walletBalance < 50 ? Colors.redAccent : const Color(0xFF10B981),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),

                // Cash/Wallet selection toggle
                const Text(
                  "SELECT PAYMENT MODE",
                  style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, letterSpacing: 1.1, color: Colors.grey),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Expanded(
                      child: _buildModeButton(
                        label: "Wallet Debit",
                        icon: Icons.account_balance_wallet,
                        isActive: _paymentMode == "WALLET",
                        onTap: () => setState(() => _paymentMode = "WALLET"),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: _buildModeButton(
                        label: "Cash Order",
                        icon: Icons.payments_outlined,
                        isActive: _paymentMode == "CASH",
                        onTap: () => setState(() => _paymentMode = "CASH"),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 20),

                // Menu Header Label
                const Text(
                  "TEA MENU & SNACKS",
                  style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, letterSpacing: 1.1, color: Colors.grey),
                ),
                const SizedBox(height: 10),

                // Incrementor List
                Expanded(
                  child: ListView.builder(
                    itemCount: _menu.length,
                    itemBuilder: (context, index) {
                      final item = _menu[index];
                      return Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(0xFF18181B),
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: const Color(0xFF27272A)),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(item["name"], style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Colors.white)),
                                const SizedBox(height: 2),
                                Text("Price: ₹\${item["price"].toStringAsFixed(0)} / Unit", style: const TextStyle(fontSize: 11, color: Colors.grey)),
                              ],
                            ),
                            Row(
                              children: [
                                _buildCircleButton(Icons.remove, () => _decrementQty(index)),
                                Container(
                                  width: 32,
                                  alignment: Alignment.center,
                                  child: Text(
                                    "\${item["qty"]}",
                                    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: Colors.white),
                                  ),
                                ),
                                _buildCircleButton(Icons.add, () => _incrementQty(index)),
                              ],
                            ),
                          ],
                        ),
                      );
                    },
                  ),
                ),

                // Grand Total & Submit Order Action Button
                Container(
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  border: const Border(top: BorderSide(color: Color(0xFF27272A))),
                  child: Column(
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text("Selected Items: \$_totalCount", style: const TextStyle(fontSize: 11, color: Colors.grey)),
                              const Text("TOTAL COST:", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Colors.white)),
                            ],
                          ),
                          Text(
                            "₹\${_totalPrice.toStringAsFixed(2)}",
                            style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: Color(0xFFD97706)),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      SizedBox(
                        width: double.infinity,
                        height: 48,
                        child: ElevatedButton(
                          onPressed: _totalCount == 0
                              ? null
                              : () {
                                  if (_paymentMode == "WALLET" && refCustomer.walletBalance < _totalPrice) {
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      const SnackBar(content: Text("Insufficient Wallet Balance! Select Cash or recharge wallet."), backgroundColor: Colors.red),
                                    );
                                    return;
                                  }

                                  final List<OrderItemModel> items = _menu
                                      .where((m) => m["qty"] > 0)
                                      .map((m) => OrderItemModel(
                                            teaId: m["id"],
                                            teaName: m["name"],
                                            price: m["price"],
                                            quantity: m["qty"],
                                          ))
                                      .toList();

                                  context.read<WalletBloc>().add(
                                        PlaceOrderEvent(
                                          refCustomer.id,
                                          items,
                                          mode: _paymentMode,
                                        ),
                                      );

                                  Navigator.of(context).pop();
                                },
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFFD97706),
                            disabledBackgroundColor: const Color(0xFF27272A),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                          ),
                          child: Text(
                            _paymentMode == "CASH" ? "CONFIRM CASH ORDER" : "CONFIRM & DEBIT WALLET",
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Colors.white),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildModeButton({required String label, required IconData icon, required bool isActive, required VoidCallback onTap}) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12),
        decoration: BoxDecoration(
          color: isActive ? const Color(0xFFD97706) : const Color(0xFF18181B),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: isActive ? const Color(0xFFF59E0B) : const Color(0xFF27272A)),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 16, color: isActive ? Colors.white : Colors.grey),
            const SizedBox(width: 8),
            Text(label, style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: isActive ? Colors.white : Colors.grey)),
          ],
        ),
      ),
    );
  }

  Widget _buildCircleButton(IconData icon, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(6),
        decoration: const BoxDecoration(
          color: Color(0xFF27272A),
          shape: BoxShape.circle,
        ),
        child: Icon(icon, size: 16, color: Colors.white),
      ),
    );
  }
}
`
  },
  {
    path: 'lib/views/qr_scanner_screen.dart',
    language: 'dart',
    content: `import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import '../bloc/wallet_bloc.dart';
import 'customer_detail_screen.dart';
import 'order_placement_screen.dart';

class QrScannerScreen extends StatefulWidget {
  final bool isOrderMode; // If true, navigates to order billing. If false, opens shop details.

  const QrScannerScreen({super.key, this.isOrderMode = false});

  @override
  State<QrScannerScreen> createState() => _QrScannerScreenState();
}

class _QrScannerScreenState extends State<QrScannerScreen> {
  final MobileScannerController _cameraController = MobileScannerController();
  bool _hasScanned = false;

  @override
  void dispose() {
    _cameraController.dispose();
    super.dispose();
  }

  void _onDetect(BarcodeCapture capture) {
    if (_hasScanned) return;

    final List<Barcode> barcodes = capture.barcodes;
    if (barcodes.isNotEmpty) {
      final String? codeVal = barcodes.first.rawValue;
      if (codeVal != null) {
        setState(() {
          _hasScanned = true;
        });

        // Expected QR format: teadrop://customer/TD001
        final Uri? parsedUri = Uri.tryParse(codeVal);
        String customerId = "";
        if (parsedUri != null && parsedUri.scheme == "teadrop") {
          customerId = parsedUri.pathSegments.last;
        } else {
          // Fallback if raw text matches ID format directly
          customerId = codeVal.trim().toUpperCase();
        }

        final state = context.read<WalletBloc>().state;
        final customerMatch = state.customers.where((c) => c.id == customerId);

        if (customerMatch.isNotEmpty) {
          final customer = customerMatch.first;
          _cameraController.stop();

          Navigator.of(context).pushReplacement(
            MaterialPageRoute(
              builder: (context) => widget.isOrderMode
                  ? OrderPlacementScreen(customer: customer)
                  : CustomerDetailScreen(customer: customer),
            ),
          );
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text("Unrecognized Member Shop QR: \$codeVal"),
              backgroundColor: Colors.red,
            ),
          );
          // Resume scanning after brief delay
          Future.delayed(const Duration(seconds: 2), () {
            if (mounted) {
              setState(() {
                _hasScanned = false;
              });
            }
          });
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.isOrderMode ? "Scan QR for Billing" : "Scan QR to Open Shop", style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
        actions: [
          IconButton(
            color: Colors.white,
            icon: ValueListenableBuilder(
              valueListenable: _cameraController.torchState,
              builder: (context, state, child) {
                switch (state) {
                  case TorchState.off:
                    return const Icon(Icons.flash_off, color: Colors.grey);
                  case TorchState.on:
                    return const Icon(Icons.flash_on, color: Colors.yellow);
                }
              },
            ),
            iconSize: 20.0,
            onPressed: () => _cameraController.toggleTorch(),
          ),
          IconButton(
            color: Colors.white,
            icon: ValueListenableBuilder(
              valueListenable: _cameraController.cameraFacingState,
              builder: (context, state, child) {
                switch (state) {
                  case CameraFacing.front:
                    return const Icon(Icons.camera_front);
                  case CameraFacing.back:
                    return const Icon(Icons.camera_rear);
                }
              },
            ),
            iconSize: 20.0,
            onPressed: () => _cameraController.switchCamera(),
          ),
        ],
      ),
      body: Stack(
        children: [
          // Actual Mobile Scanner Component
          MobileScanner(
            controller: _cameraController,
            onDetect: _onDetect,
          ),

          // Custom visual scanner alignment outline frame overlay
          _buildScannerOverlay(context),
        ],
      ),
    );
  }

  Widget _buildScannerOverlay(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final double width = constraints.maxWidth;
        final double height = constraints.maxHeight;
        final double boxSize = width * 0.65;

        return Stack(
          children: [
            // Darkened backgrounds
            ColorFiltered(
              colorFilter: ColorFilter.mode(
                Colors.black.withOpacity(0.5),
                BlendMode.srcOut,
              ),
              child: Stack(
                children: [
                  Container(
                    decoration: const BoxDecoration(
                      color: Colors.transparent,
                    ),
                  ),
                  Center(
                    child: Container(
                      width: boxSize,
                      height: boxSize,
                      decoration: BoxDecoration(
                        color: Colors.black,
                        borderRadius: BorderRadius.circular(24),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Corner decorative borders
            Center(
              child: Container(
                width: boxSize,
                height: boxSize,
                decoration: BoxDecoration(
                  border: Border.all(color: const Color(0xFFD97706), width: 3),
                  borderRadius: BorderRadius.circular(24),
                ),
              ),
            ),

            // Instructional Text
            Positioned(
              bottom: height * 0.15,
              left: 0,
              right: 0,
              child: const Text(
                "Center any Shop QR code within the frame",
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.bold,
                  fontSize: 12,
                  letterSpacing: 0.5,
                  shadows: [
                    Shadow(color: Colors.black, blurRadius: 4, offset: Offset(0, 2)),
                  ],
                ),
              ),
            )
          ],
        );
      },
    );
  }
}
`
  },
  {
    path: 'lib/views/reports_screen.dart',
    language: 'dart',
    content: `import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:open_file/open_file.dart';
import '../bloc/wallet_bloc.dart';

class ReportsScreen extends StatelessWidget {
  const ReportsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 2,
      child: Scaffold(
        appBar: AppBar(
          title: const Text("Business Ledger & Reports", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
          bottom: const TabBar(
            tabs: [
              Tab(text: "Daily Report", icon: Icon(Icons.today, size: 18)),
              Tab(text: "Monthly Report", icon: Icon(Icons.calendar_month, size: 18)),
            ],
          ),
        ),
        body: BlocListener<WalletBloc, WalletState>(
          listener: (context, state) {
            if (state.exportedFilePath != null) {
              _showExportSuccessDialog(context, state.exportedFilePath!);
            }
          },
          child: const TabBarView(
            children: [
              ReportTabContent(isMonthly: false),
              ReportTabContent(isMonthly: true),
            ],
          ),
        ),
      ),
    );
  }

  void _showExportSuccessDialog(BuildContext context, String path) {
    showDialog(
      context: context,
      builder: (context) {
        return AlertDialog(
          title: const Row(
            children: [
              Icon(Icons.check_circle, color: Colors.emerald),
              SizedBox(width: 10),
              Text("Export Complete"),
            ],
          ),
          content: Text("Your ledger document has been generated successfully:\\n\\n\$path"),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text("Dismiss"),
            ),
            ElevatedButton(
              onPressed: () {
                Navigator.of(context).pop();
                OpenFile.open(path);
              },
              child: const Text("Open File"),
            ),
          ],
        );
      },
    );
  }
}

class ReportTabContent extends StatelessWidget {
  final bool isMonthly;

  const ReportTabContent({super.key, required this.isMonthly});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<WalletBloc, WalletState>(
      builder: (context, state) {
        final breakdown = isMonthly ? state.teaWiseBreakdownMonthly : state.teaWiseBreakdownToday;
        final totalCups = breakdown.values.fold(0, (sum, val) => sum + val);

        return SingleChildScrollView(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Export actions card
              _buildExportActionsCard(context),
              const SizedBox(height: 24),

              // Analytical Tea Breakdown Label
              const Text(
                "TEA DISPATCH BREAKDOWN",
                style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, letterSpacing: 1.2, color: Colors.grey),
              ),
              const SizedBox(height: 12),

              if (breakdown.isEmpty)
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(24),
                  decoration: BoxDecoration(
                    color: const Color(0xFF18181B),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: const Color(0xFF27272A)),
                  ),
                  child: const Center(
                    child: Text(
                      "No tea dispatches recorded for this duration.",
                      style: TextStyle(color: Colors.grey, fontSize: 12, italic: true),
                    ),
                  ),
                )
              else ...[
                // High-level visual bar list
                ListView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: breakdown.keys.length,
                  itemBuilder: (context, index) {
                    final teaName = breakdown.keys.elementAt(index);
                    final cups = breakdown[teaName]!;
                    final percent = totalCups > 0 ? cups / totalCups : 0.0;

                    return Container(
                      margin: const EdgeInsets.only(bottom: 12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(teaName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Colors.white)),
                              Text("\$cups Cups (\${(percent * 100).toStringAsFixed(0)}%)", style: const TextStyle(fontSize: 11, color: Colors.grey, fontWeight: FontWeight.bold)),
                            ],
                          ),
                          const SizedBox(height: 6),
                          ClipRRect(
                            borderRadius: BorderRadius.circular(4),
                            child: LinearProgressIndicator(
                              value: percent,
                              minHeight: 8,
                              backgroundColor: const Color(0xFF27272A),
                              color: const Color(0xFFD97706),
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                ),
              ],
            ],
          ),
        );
      },
    );
  }

  Widget _buildExportActionsCard(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF18181B),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFF27272A)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            isMonthly ? "MONTHLY DATA DISPATCH" : "DAILY LEDGER DISPATCH",
            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13, color: Colors.white),
          ),
          const SizedBox(height: 4),
          const Text(
            "Compile and share clean database archives in PDF or Excel sheets.",
            style: TextStyle(fontSize: 11, color: Colors.grey),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: () {
                    context.read<WalletBloc>().add(ExportPdfReportEvent(isMonthly: isMonthly));
                  },
                  icon: const Icon(Icons.picture_as_pdf, size: 16, color: Colors.white),
                  label: const Text("Export PDF", style: TextStyle(fontSize: 12, color: Colors.white, fontWeight: FontWeight.bold)),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.red.shade900,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: () {
                    context.read<WalletBloc>().add(ExportExcelReportEvent(isMonthly: isMonthly));
                  },
                  icon: const Icon(Icons.grid_on, size: 16, color: Colors.white),
                  label: const Text("Export Excel", style: TextStyle(fontSize: 12, color: Colors.white, fontWeight: FontWeight.bold)),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.emerald.shade900,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                ),
              ),
            ],
          )
        ],
      ),
    );
  }
}
`
  },
  {
    path: 'lib/services/pdf_service.dart',
    language: 'dart',
    content: `import 'dart:io';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:path_provider/path_provider.dart';
import '../data/models/transaction_model.dart';
import '../data/models/customer_model.dart';

class PdfService {
  static Future<File> generateReceiptPdf(TransactionModel transaction) async {
    final pdf = pw.Document();

    pdf.addPage(
      pw.Page(
        pageFormat: PdfPageFormat.roll80, // Thermal printer receipt standard size
        build: (pw.Context context) {
          return pw.Container(
            padding: const pw.EdgeInsets.all(10),
            child: pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.start,
              children: [
                pw.Center(
                  child: pw.Text("TEADROP WALLET", style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 16)),
                ),
                pw.Center(
                  child: pw.Text("Receipt & Ledger Ticket", style: const pw.TextStyle(fontSize: 10)),
                ),
                pw.SizedBox(height: 10),
                pw.Divider(thickness: 1),
                pw.SizedBox(height: 5),
                pw.Text("TXID: \${transaction.id}", style: const pw.TextStyle(fontSize: 9)),
                pw.Text("Date: \${transaction.timestamp.toLocal().toString().split('.')[0]}", style: const pw.TextStyle(fontSize: 9)),
                pw.Text("Shop: \${transaction.shopName}", style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                pw.Text("Customer ID: \${transaction.customerId}", style: const pw.TextStyle(fontSize: 9)),
                pw.SizedBox(height: 5),
                pw.Divider(thickness: 1),
                pw.SizedBox(height: 5),
                pw.Text("Type: \${transaction.type == TransactionType.recharge ? 'RECHARGE' : 'ORDER'}", style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                pw.Text("Details: \${transaction.details}", style: const pw.TextStyle(fontSize: 9)),
                pw.Text("Payment Mode: \${transaction.paymentMode}", style: const pw.TextStyle(fontSize: 9)),
                pw.SizedBox(height: 10),
                pw.Row(
                  mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                  children: [
                    pw.Text("TOTAL:", style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 12)),
                    pw.Text("INR \${transaction.amount.toStringAsFixed(2)}", style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 12)),
                  ],
                ),
                pw.SizedBox(height: 15),
                pw.Divider(thickness: 1),
                pw.Center(
                  child: pw.Text("Thank you for your business!", style: const pw.TextStyle(fontSize: 8, fontStyle: pw.FontStyle.italic)),
                ),
              ],
            ),
          );
        },
      ),
    );

    final output = await getTemporaryDirectory();
    final file = File("\${output.path}/receipt_\${transaction.id}.pdf");
    await file.writeAsBytes(await pdf.save());
    return file;
  }

  static Future<File> generateReportPdf(List<TransactionModel> transactions, String reportTitle) async {
    final pdf = pw.Document();

    pdf.addPage(
      pw.MultiPage(
        pageFormat: PdfPageFormat.a4,
        margin: const pw.EdgeInsets.all(32),
        build: (pw.Context context) {
          return [
            pw.Header(
              level: 0,
              child: pw.Row(
                mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                children: [
                  pw.Text("TEADROP SYSTEM REPORT", style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 18)),
                  pw.Text(reportTitle, style: const pw.TextStyle(fontSize: 12)),
                ],
              ),
            ),
            pw.SizedBox(height: 15),
            pw.TableHelper.fromTextArray(
              headers: ['Txn ID', 'Shop Name', 'Type', 'Amount', 'Date', 'Details'],
              data: transactions.map((t) => [
                t.id,
                t.shopName,
                t.type == TransactionType.recharge ? 'RECHARGE' : 'ORDER',
                "INR \${t.amount.toStringAsFixed(0)}",
                t.timestamp.toLocal().toString().split(' ')[0],
                t.details,
              ]).toList(),
              headerStyle: pw.TextStyle(fontWeight: pw.FontWeight.bold),
              cellHeight: 24,
              cellAlignments: {
                0: pw.Alignment.centerLeft,
                1: pw.Alignment.centerLeft,
                2: pw.Alignment.center,
                3: pw.Alignment.centerRight,
                4: pw.Alignment.center,
                5: pw.Alignment.centerLeft,
              },
            ),
          ];
        },
      ),
    );

    final output = await getTemporaryDirectory();
    final file = File("\${output.path}/report_\${DateTime.now().millisecondsSinceEpoch}.pdf");
    await file.writeAsBytes(await pdf.save());
    return file;
  }
}
`
  },
  {
    path: 'lib/services/excel_service.dart',
    language: 'dart',
    content: `import 'dart:io';
import 'package:excel/excel.dart';
import 'package:path_provider/path_provider.dart';
import '../data/models/transaction_model.dart';

class ExcelService {
  static Future<File> exportTransactionsToExcel(List<TransactionModel> transactions, String sheetName) async {
    final excel = Excel.createExcel();
    final Sheet sheetObject = excel[sheetName];
    excel.delete('Sheet1'); // Remove default sheet

    // Header styling / row
    sheetObject.appendRow([
      CellValue.withValue('Transaction ID'),
      CellValue.withValue('Customer ID'),
      CellValue.withValue('Shop Name'),
      CellValue.withValue('Owner Name'),
      CellValue.withValue('Type'),
      CellValue.withValue('Amount (INR)'),
      CellValue.withValue('Date'),
      CellValue.withValue('Details'),
      CellValue.withValue('Payment Mode')
    ]);

    for (var txn in transactions) {
      sheetObject.appendRow([
        CellValue.withValue(txn.id),
        CellValue.withValue(txn.customerId),
        CellValue.withValue(txn.shopName),
        CellValue.withValue(txn.customerName),
        CellValue.withValue(txn.type == TransactionType.recharge ? 'RECHARGE' : 'ORDER'),
        CellValue.withValue(txn.amount),
        CellValue.withValue(txn.timestamp.toIso8601String()),
        CellValue.withValue(txn.details),
        CellValue.withValue(txn.paymentMode),
      ]);
    }

    final output = await getTemporaryDirectory();
    final String path = "\${output.path}/teadrop_ledger_\${DateTime.now().millisecondsSinceEpoch}.xlsx";
    final File file = File(path);
    final bytes = excel.save();
    if (bytes != null) {
      await file.writeAsBytes(bytes);
    }
    return file;
  }
}
`
  },
  {
    path: 'lib/services/firebase_service.dart',
    language: 'dart',
    content: `import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_core/firebase_core.dart';
import '../models/customer_model.dart';
import '../models/transaction_model.dart';

class FirebaseService {
  static final FirebaseService _instance = FirebaseService._internal();
  factory FirebaseService() => _instance;
  FirebaseService._internal();

  bool _isInitialized = false;

  Future<void> initialize() async {
    try {
      await Firebase.initializeApp();
      _isInitialized = true;
    } catch (e) {
      // In development or if google-services.json is missing, fail gracefully
      print("Firebase initialization skipped or failed: \$e");
    }
  }

  bool get isAvailable => _isInitialized;

  FirebaseFirestore get firestore => FirebaseFirestore.instance;

  Future<void> syncCustomerToCloud(CustomerModel customer) async {
    if (!isAvailable) return;
    try {
      await firestore.collection('customers').doc(customer.id).set(customer.toMap());
    } catch (e) {
      print("Error syncing customer to Firebase: \$e");
    }
  }

  Future<void> syncTransactionToCloud(TransactionModel transaction) async {
    if (!isAvailable) return;
    try {
      await firestore.collection('transactions').doc(transaction.id).set(transaction.toMap());
    } catch (e) {
      print("Error syncing transaction to Firebase: \$e");
    }
  }

  Future<List<CustomerModel>> fetchCustomersFromCloud() async {
    if (!isAvailable) return [];
    try {
      final snapshot = await firestore.collection('customers').get();
      return snapshot.docs.map((doc) => CustomerModel.fromMap(doc.data())).toList();
    } catch (e) {
      print("Error fetching customers from Firebase: \$e");
      return [];
    }
  }

  Future<List<TransactionModel>> fetchTransactionsFromCloud() async {
    if (!isAvailable) return [];
    try {
      final snapshot = await firestore.collection('transactions').get();
      return snapshot.docs.map((doc) => TransactionModel.fromMap(doc.data())).toList();
    } catch (e) {
      print("Error fetching transactions from Firebase: \$e");
      return [];
    }
  }
}
`
  },
  {
    path: 'android/app/src/main/AndroidManifest.xml',
    language: 'xml',
    content: `<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.teadrop.wallet">
    
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />

    <application
        android:label="TeaDrop Wallet"
        android:name="\${applicationName}"
        android:icon="@mipmap/ic_launcher">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:theme="@style/LaunchTheme"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|smallestScreenSize|locale|layoutDirection|fontScale|screenLayout|density|uiMode"
            android:hardwareAccelerated="true"
            android:windowSoftInputMode="adjustResize">
            <meta-data
              android:name="io.flutter.embedding.android.NormalTheme"
              android:resource="@style/NormalTheme"
              />
            <intent-filter>
                <action android:name="android.intent.action.MAIN"/>
                <category android:name="android.intent.category.LAUNCHER"/>
            </intent-filter>
        </activity>
        <meta-data
            android:name="flutterEmbedding"
            android:value="2" />
    </application>
</manifest>
`
  },
  {
    path: 'android/build.gradle',
    language: 'groovy',
    content: `buildscript {
    ext.kotlin_version = '1.8.22'
    repositories {
        google()
        mavenCentral()
    }

    dependencies {
        classpath 'com.android.tools.build:gradle:7.3.0'
        classpath "org.jetbrains.kotlin:kotlin-gradle-plugin:\$kotlin_version"
        classpath 'com.google.gms:google-services:4.3.15'
    }
}

allprojects {
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.buildDir = '../build'
subprojects {
    project.buildDir = "\${rootProject.buildDir}/\${project.name}"
}
subprojects {
    project.evaluationDependsOn(':app')
}

tasks.register("clean", Delete) {
    delete rootProject.buildDir
}
`
  },
  {
    path: 'android/app/build.gradle',
    language: 'groovy',
    content: `def localProperties = new Properties()
def localPropertiesFile = rootProject.file('local.properties')
if (localPropertiesFile.exists()) {
    localPropertiesFile.withReader('UTF-8') { reader ->
        localProperties.load(reader)
    }
}

def flutterRoot = localProperties.getProperty('flutter.sdk')
if (flutterRoot == null) {
    flutterRoot = ''
}

def flutterVersionCode = localProperties.getProperty('flutter.versionCode')
if (flutterVersionCode == null) {
    flutterVersionCode = '1'
}

def flutterVersionName = localProperties.getProperty('flutter.versionName')
if (flutterVersionName == null) {
    flutterVersionName = '1.0.0'
}

apply plugin: 'com.android.application'
apply plugin: 'kotlin-android'
apply from: "\$flutterRoot/packages/flutter_tools/gradle/flutter.gradle"
apply plugin: 'com.google.gms.google-services'

android {
    compileSdkVersion flutter.compileSdkVersion
    ndkVersion flutter.ndkVersion

    compileOptions {
        sourceCompatibility JavaVersion.VERSION_1_8
        targetCompatibility JavaVersion.VERSION_1_8
    }

    kotlinOptions {
        jvmTarget = '1.8'
    }

    defaultConfig {
        applicationId "com.teadrop.wallet"
        minSdkVersion 21
        targetSdkVersion flutter.targetSdkVersion
        versionCode flutterVersionCode.toInteger()
        versionName flutterVersionName
    }

    buildTypes {
        release {
            signingConfig signingConfigs.debug
        }
    }
}

flutter {
    source '../..'
}

dependencies {
    implementation "org.jetbrains.kotlin:kotlin-stdlib-jdk7:\$kotlin_version"
}
`
  }
];
