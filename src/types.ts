/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Customer {
  id: string; // e.g. TD001, TD002
  shopName: string;
  ownerName: string;
  mobileNumber: string;
  walletBalance: number;
  qrCodeData: string; // e.g. "teadrop://customer/TD001"
  createdAt: string;
  walletToken: string; // Secure random wallet token, e.g. 7F4KQ9X2P8
}

export interface TeaMenuItem {
  id: string;
  name: string;
  price: number;
  icon: string; // lucide icon identifier
  color: string; // tailwind color class
}

export interface OrderItem {
  teaId: string;
  teaName: string;
  price: number;
  quantity: number;
}

export interface Transaction {
  id: string;
  customerId: string;
  customerName: string;
  shopName: string;
  type: 'RECHARGE' | 'ORDER';
  amount: number;
  timestamp: string;
  details: string; // e.g. "Recharged ₹1000" or "Regular Tea x3, Adrak Tea x1"
  items?: OrderItem[];
  upiTxnId?: string;
}

export interface DailySalesReport {
  date: string;
  totalSales: number;
  totalCupsSold: number;
  totalWalletRecharges: number;
  teaBreakdown: {
    [teaId: string]: {
      name: string;
      cupsSold: number;
      revenue: number;
    };
  };
}
