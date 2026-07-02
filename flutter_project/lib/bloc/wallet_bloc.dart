import 'dart:io';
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
        qrCodeData: 'teadrop://customer/$nextId',
        createdAt: DateTime.now(),
      );

      await repository.addCustomer(customer);
      final customers = repository.getAllCustomers();

      emit(state.copyWith(
        isLoading: false,
        customers: customers,
        searchResults: customers,
        successMessage: 'Shop ${event.shopName} (ID: $nextId) Registered Successfully!',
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
        id: 'TXN-${DateTime.now().millisecondsSinceEpoch}',
        customerId: customer.id,
        customerName: customer.ownerName,
        shopName: customer.shopName,
        type: TransactionType.recharge,
        amount: event.amount,
        timestamp: DateTime.now(),
        details: 'Wallet recharged ₹${event.amount.toStringAsFixed(0)} (Bal: ₹${newBalance.toStringAsFixed(0)})',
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
        successMessage: '₹${event.amount.toStringAsFixed(0)} Recharged successfully for ${customer.shopName}!',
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
            errorMessage: 'Insufficient Wallet Balance! Required: ₹${totalCost.toStringAsFixed(0)}, Available: ₹${customer.walletBalance.toStringAsFixed(0)}',
          ));
          return;
        }
        customer.walletBalance -= totalCost;
        await repository.updateCustomer(customer);
      }

      final details = event.items.map((i) => '${i.teaName} x${i.quantity}').join(', ') + 
          (event.mode == "CASH" ? " [Cash Payment]" : " [Wallet Debit]");

      final txn = TransactionModel(
        id: 'TXN-${DateTime.now().millisecondsSinceEpoch}',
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
            ? 'Cash Order of ₹${totalCost.toStringAsFixed(0)} processed successfully!'
            : 'Order of ₹${totalCost.toStringAsFixed(0)} placed! Wallet Balance: ₹${customer.walletBalance.toStringAsFixed(0)}',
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

      final title = event.isMonthly ? "Monthly Business Report (${now.year}-${now.month})" : "Daily Ledger Report (${now.year}-${now.month}-${now.day})";
      final file = await PdfService.generateReportPdf(filteredTxns, title);

      emit(state.copyWith(
        isLoading: false,
        exportedFilePath: file.path,
        successMessage: 'PDF Report exported successfully to temporary directory!',
      ));
    } catch (e) {
      emit(state.copyWith(isLoading: false, errorMessage: 'Failed to export PDF: $e'));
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
      emit(state.copyWith(isLoading: false, errorMessage: 'Failed to export Excel: $e'));
    }
  }
}
