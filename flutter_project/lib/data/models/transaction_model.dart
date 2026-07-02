import 'package:hive/hive.dart';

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
