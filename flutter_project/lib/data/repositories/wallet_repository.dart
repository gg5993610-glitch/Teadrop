import 'package:hive/hive.dart';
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
    return 'TD${nextNum.toString().padLeft(3, '0')}';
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
      print("Error during cloud syncing: $e");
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
 AminPINManager {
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
