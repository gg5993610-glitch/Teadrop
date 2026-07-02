import 'package:flutter/material.dart';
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
                          Text("Owner: ${refCustomer.ownerName} • ID: ${refCustomer.id}", style: const TextStyle(fontSize: 11, color: Colors.grey)),
                        ],
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          const Text("WALLET BALANCE", style: TextStyle(fontSize: 9, color: Colors.grey, fontWeight: FontWeight.bold)),
                          Text(
                            "₹${refCustomer.walletBalance.toStringAsFixed(2)}",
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
                                Text("Price: ₹${item["price"].toStringAsFixed(0)} / Unit", style: const TextStyle(fontSize: 11, color: Colors.grey)),
                              ],
                            ),
                            Row(
                              children: [
                                _buildCircleButton(Icons.remove, () => _decrementQty(index)),
                                Container(
                                  width: 32,
                                  alignment: Alignment.center,
                                  child: Text(
                                    "${item["qty"]}",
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
                              Text("Selected Items: $_totalCount", style: const TextStyle(fontSize: 11, color: Colors.grey)),
                              const Text("TOTAL COST:", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Colors.white)),
                            ],
                          ),
                          Text(
                            "₹${_totalPrice.toStringAsFixed(2)}",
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
