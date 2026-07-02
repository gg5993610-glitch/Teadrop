import 'package:flutter/material.dart';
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
