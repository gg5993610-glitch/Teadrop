import 'package:flutter/material.dart';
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
              content: Text("Unrecognized Member Shop QR: $codeVal"),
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
