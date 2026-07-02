import 'package:flutter/material.dart';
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
                                  ? "+₹${txn.amount.toStringAsFixed(0)}"
                                  : "-₹${txn.amount.toStringAsFixed(0)}",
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
                _buildDossierRow(Icons.pin, "MEMBER ID: ${refCustomer.id}"),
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
                "₹${refCustomer.walletBalance.toStringAsFixed(2)}",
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
                  "Recharging account for ${refCustomer.shopName}",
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
