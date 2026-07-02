import 'dart:io';
import 'package:excel/excel.dart';
import 'package:path_provider/path_provider.dart';
import '../data/models/transaction_model.dart';

class ExcelService {
  static Future<File> exportTransactionsToExcel(List<TransactionModel> transactions, String sheetName) async {
    final excel = Excel.createExcel();
    final Sheet sheetObject = excel[sheetName];
    excel.delete('Sheet1'); // Remove default sheet

    // Header styling / row
    sheetObject.appendRow([
      CellValue.withValue('Transaction ID'),
      CellValue.withValue('Customer ID'),
      CellValue.withValue('Shop Name'),
      CellValue.withValue('Owner Name'),
      CellValue.withValue('Type'),
      CellValue.withValue('Amount (INR)'),
      CellValue.withValue('Date'),
      CellValue.withValue('Details'),
      CellValue.withValue('Payment Mode')
    ]);

    for (var txn in transactions) {
      sheetObject.appendRow([
        CellValue.withValue(txn.id),
        CellValue.withValue(txn.customerId),
        CellValue.withValue(txn.shopName),
        CellValue.withValue(txn.customerName),
        CellValue.withValue(txn.type == TransactionType.recharge ? 'RECHARGE' : 'ORDER'),
        CellValue.withValue(txn.amount),
        CellValue.withValue(txn.timestamp.toIso8601String()),
        CellValue.withValue(txn.details),
        CellValue.withValue(txn.paymentMode),
      ]);
    }

    final output = await getTemporaryDirectory();
    final String path = "${output.path}/teadrop_ledger_${DateTime.now().millisecondsSinceEpoch}.xlsx";
    final File file = File(path);
    final bytes = excel.save();
    if (bytes != null) {
      await file.writeAsBytes(bytes);
    }
    return file;
  }
}
