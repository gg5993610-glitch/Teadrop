import 'package:cloud_firestore/cloud_firestore.dart';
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
      print("Firebase initialization skipped or failed: $e");
    }
  }

  bool get isAvailable => _isInitialized;

  FirebaseFirestore get firestore => FirebaseFirestore.instance;

  Future<void> syncCustomerToCloud(CustomerModel customer) async {
    if (!isAvailable) return;
    try {
      await firestore.collection('customers').doc(customer.id).set(customer.toMap());
    } catch (e) {
      print("Error syncing customer to Firebase: $e");
    }
  }

  Future<void> syncTransactionToCloud(TransactionModel transaction) async {
    if (!isAvailable) return;
    try {
      await firestore.collection('transactions').doc(transaction.id).set(transaction.toMap());
    } catch (e) {
      print("Error syncing transaction to Firebase: $e");
    }
  }

  Future<List<CustomerModel>> fetchCustomersFromCloud() async {
    if (!isAvailable) return [];
    try {
      final snapshot = await firestore.collection('customers').get();
      return snapshot.docs.map((doc) => CustomerModel.fromMap(doc.data())).toList();
    } catch (e) {
      print("Error fetching customers from Firebase: $e");
      return [];
    }
  }

  Future<List<TransactionModel>> fetchTransactionsFromCloud() async {
    if (!isAvailable) return [];
    try {
      final snapshot = await firestore.collection('transactions').get();
      return snapshot.docs.map((doc) => TransactionModel.fromMap(doc.data())).toList();
    } catch (e) {
      print("Error fetching transactions from Firebase: $e");
      return [];
    }
  }
}
