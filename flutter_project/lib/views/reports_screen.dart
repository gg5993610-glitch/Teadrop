import 'package:flutter/material.dart';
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
          content: Text("Your ledger document has been generated successfully:\n\n$path"),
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
                              Text("$cups Cups (${(percent * 100).toStringAsFixed(0)}%)", style: const TextStyle(fontSize: 11, color: Colors.grey, fontWeight: FontWeight.bold)),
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
