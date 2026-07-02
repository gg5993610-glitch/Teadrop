import 'dart:io';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:path_provider/path_provider.dart';
import '../data/models/transaction_model.dart';
import '../data/models/customer_model.dart';

class PdfService {
  static Future<File> generateReceiptPdf(TransactionModel transaction) async {
    final pdf = pw.Document();

    pdf.addPage(
      pw.Page(
        pageFormat: PdfPageFormat.roll80, // Thermal printer receipt standard size
        build: (pw.Context context) {
          return pw.Container(
            padding: const pw.EdgeInsets.all(10),
            child: pw.Column(
              crossAxisAlignment: pw.CrossAxisAlignment.start,
              children: [
                pw.Center(
                  child: pw.Text("TEADROP WALLET", style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 16)),
                ),
                pw.Center(
                  child: pw.Text("Receipt & Ledger Ticket", style: const pw.TextStyle(fontSize: 10)),
                ),
                pw.SizedBox(height: 10),
                pw.Divider(thickness: 1),
                pw.SizedBox(height: 5),
                pw.Text("TXID: ${transaction.id}", style: const pw.TextStyle(fontSize: 9)),
                pw.Text("Date: ${transaction.timestamp.toLocal().toString().split('.')[0]}", style: const pw.TextStyle(fontSize: 9)),
                pw.Text("Shop: ${transaction.shopName}", style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                pw.Text("Customer ID: ${transaction.customerId}", style: const pw.TextStyle(fontSize: 9)),
                pw.SizedBox(height: 5),
                pw.Divider(thickness: 1),
                pw.SizedBox(height: 5),
                pw.Text("Type: ${transaction.type == TransactionType.recharge ? 'RECHARGE' : 'ORDER'}", style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 10)),
                pw.Text("Details: ${transaction.details}", style: const pw.TextStyle(fontSize: 9)),
                pw.Text("Payment Mode: ${transaction.paymentMode}", style: const pw.TextStyle(fontSize: 9)),
                pw.SizedBox(height: 10),
                pw.Row(
                  mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                  children: [
                    pw.Text("TOTAL:", style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 12)),
                    pw.Text("INR ${transaction.amount.toStringAsFixed(2)}", style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 12)),
                  ],
                ),
                pw.SizedBox(height: 15),
                pw.Divider(thickness: 1),
                pw.Center(
                  child: pw.Text("Thank you for your business!", style: const pw.TextStyle(fontSize: 8, fontStyle: pw.FontStyle.italic)),
                ),
              ],
            ),
          );
        },
      ),
    );

    final output = await getTemporaryDirectory();
    final file = File("${output.path}/receipt_${transaction.id}.pdf");
    await file.writeAsBytes(await pdf.save());
    return file;
  }

  static Future<File> generateReportPdf(List<TransactionModel> transactions, String reportTitle) async {
    final pdf = pw.Document();

    pdf.addPage(
      pw.MultiPage(
        pageFormat: PdfPageFormat.a4,
        margin: const pw.EdgeInsets.all(32),
        build: (pw.Context context) {
          return [
            pw.Header(
              level: 0,
              child: pw.Row(
                mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
                children: [
                  pw.Text("TEADROP SYSTEM REPORT", style: pw.TextStyle(fontWeight: pw.FontWeight.bold, fontSize: 18)),
                  pw.Text(reportTitle, style: const pw.TextStyle(fontSize: 12)),
                ],
              ),
            ),
            pw.SizedBox(height: 15),
            pw.TableHelper.fromTextArray(
              headers: ['Txn ID', 'Shop Name', 'Type', 'Amount', 'Date', 'Details'],
              data: transactions.map((t) => [
                t.id,
                t.shopName,
                t.type == TransactionType.recharge ? 'RECHARGE' : 'ORDER',
                "INR ${t.amount.toStringAsFixed(0)}",
                t.timestamp.toLocal().toString().split(' ')[0],
                t.details,
              ]).toList(),
              headerStyle: pw.TextStyle(fontWeight: pw.FontWeight.bold),
              cellHeight: 24,
              cellAlignments: {
                0: pw.Alignment.centerLeft,
                1: pw.Alignment.centerLeft,
                2: pw.Alignment.center,
                3: pw.Alignment.centerRight,
                4: pw.Alignment.center,
                5: pw.Alignment.centerLeft,
              },
            ),
          ];
        },
      ),
    );

    final output = await getTemporaryDirectory();
    final file = File("${output.path}/report_${DateTime.now().millisecondsSinceEpoch}.pdf");
    await file.writeAsBytes(await pdf.save());
    return file;
  }
}
