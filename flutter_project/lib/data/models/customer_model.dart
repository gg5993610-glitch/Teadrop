import 'package:hive/hive.dart';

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
