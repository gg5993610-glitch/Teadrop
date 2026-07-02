/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Customer, TeaMenuItem, Transaction } from './types';

export const DEFAULT_TEA_MENU: TeaMenuItem[] = [
  {
    id: 'tea_reg',
    name: 'Regular Tea',
    price: 10,
    icon: 'Coffee', // Simple hot cup
    color: 'amber',
  },
  {
    id: 'tea_adrak',
    name: 'Adrak Tea',
    price: 15,
    icon: 'Sparkles', // Ginger heat/kick
    color: 'orange',
  },
  {
    id: 'tea_elaichi',
    name: 'Elaichi Tea',
    price: 15,
    icon: 'Leaf', // Cardamom herb/seed
    color: 'emerald',
  },
  {
    id: 'tea_kesar',
    name: 'Kesar Elaichi Tea',
    price: 20,
    icon: 'Flame', // Saffron luxury
    color: 'yellow',
  }
];

export const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: 'TD001',
    shopName: 'Chai Sutta Bar',
    ownerName: 'Anand Kumar',
    mobileNumber: '9876543210',
    walletBalance: 750,
    qrCodeData: 'TD001',
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    walletToken: '7F4KQ9X2P8'
  },
  {
    id: 'TD002',
    shopName: 'Sharma Ji Kitley',
    ownerName: 'Rajesh Sharma',
    mobileNumber: '9988776655',
    walletBalance: 35, // Below ₹50 low balance alert!
    qrCodeData: 'TD002',
    createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
    walletToken: 'X9Y3K8P1Q2'
  },
  {
    id: 'TD003',
    shopName: 'Kullhad Point',
    ownerName: 'Vikram Singh',
    mobileNumber: '9123456789',
    walletBalance: 1200,
    qrCodeData: 'TD003',
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    walletToken: 'M4N5P6Q7R8'
  },
  {
    id: 'TD004',
    shopName: 'The Tapri Hub',
    ownerName: 'Meera Patel',
    mobileNumber: '9456712300',
    walletBalance: 45, // Below ₹50 alert!
    qrCodeData: 'TD004',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    walletToken: 'B2C3D4E5F6'
  },
  {
    id: 'TD005',
    shopName: 'Gupta Sweets & Chai',
    ownerName: 'Sanjay Gupta',
    mobileNumber: '9898123456',
    walletBalance: 2400,
    qrCodeData: 'TD005',
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    walletToken: 'H7J8K9L1M2'
  }
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'TXN-1719912000000',
    customerId: 'TD001',
    customerName: 'Anand Kumar',
    shopName: 'Chai Sutta Bar',
    type: 'RECHARGE',
    amount: 1000,
    timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    details: 'Wallet recharged with ₹1000'
  },
  {
    id: 'TXN-1719913000000',
    customerId: 'TD001',
    customerName: 'Anand Kumar',
    shopName: 'Chai Sutta Bar',
    type: 'ORDER',
    amount: 250,
    timestamp: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000).toISOString(),
    details: 'Regular Tea x25',
    items: [
      { teaId: 'tea_reg', teaName: 'Regular Tea', price: 10, quantity: 25 }
    ]
  },
  {
    id: 'TXN-1719914000000',
    customerId: 'TD002',
    customerName: 'Rajesh Sharma',
    shopName: 'Sharma Ji Kitley',
    type: 'RECHARGE',
    amount: 500,
    timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    details: 'Wallet recharged with ₹500'
  },
  {
    id: 'TXN-1719915000000',
    customerId: 'TD002',
    customerName: 'Rajesh Sharma',
    shopName: 'Sharma Ji Kitley',
    type: 'ORDER',
    amount: 465,
    timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    details: 'Adrak Tea x20, Kesar Elaichi Tea x5, Regular Tea x4',
    items: [
      { teaId: 'tea_adrak', teaName: 'Adrak Tea', price: 15, quantity: 20 },
      { teaId: 'tea_kesar', teaName: 'Kesar Elaichi Tea', price: 20, quantity: 5 },
      { teaId: 'tea_reg', teaName: 'Regular Tea', price: 10, quantity: 4 }
    ]
  },
  {
    id: 'TXN-1719916000000',
    customerId: 'TD003',
    customerName: 'Vikram Singh',
    shopName: 'Kullhad Point',
    type: 'RECHARGE',
    amount: 1500,
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    details: 'Wallet recharged with ₹1500'
  },
  {
    id: 'TXN-1719917000000',
    customerId: 'TD003',
    customerName: 'Vikram Singh',
    shopName: 'Kullhad Point',
    type: 'ORDER',
    amount: 300,
    timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    details: 'Elaichi Tea x20',
    items: [
      { teaId: 'tea_elaichi', teaName: 'Elaichi Tea', price: 15, quantity: 20 }
    ]
  },
  {
    id: 'TXN-1719918000000',
    customerId: 'TD004',
    customerName: 'Meera Patel',
    shopName: 'The Tapri Hub',
    type: 'ORDER',
    amount: 105,
    timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    details: 'Regular Tea x3, Adrak Tea x5',
    items: [
      { teaId: 'tea_reg', teaName: 'Regular Tea', price: 10, quantity: 3 },
      { teaId: 'tea_adrak', teaName: 'Adrak Tea', price: 15, quantity: 5 }
    ]
  }
];
