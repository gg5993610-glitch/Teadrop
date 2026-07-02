/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Customer, Transaction } from './types';
import { INITIAL_CUSTOMERS, INITIAL_TRANSACTIONS } from './mockData';
import MobileSimulator from './components/MobileSimulator';
import DeveloperExporter from './components/DeveloperExporter';
import CustomerWalletPortal from './components/CustomerWalletPortal';
import { syncAllCustomersToFirestore } from './lib/firebase';
import { Coffee, Info, RefreshCw, Smartphone, Code, Heart } from 'lucide-react';

export default function App() {
  // Database State (initialized from LocalStorage or default mock lists)
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [workspaceTab, setWorkspaceTab] = useState<'app' | 'code'>('app'); // For smaller screens
  const [walletPortalToken, setWalletPortalToken] = useState<string | null>(null);

  // Helper to generate secure alphanumeric token
  const generateSecureToken = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 10; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  // Ensure every loaded customer has valid, non-undefined parameters
  const sanitizeCustomers = (list: any[]): Customer[] => {
    if (!Array.isArray(list)) return [];
    return list.map(item => {
      let token = item.walletToken;
      if (!token) {
        if (item.qrCodeData && item.qrCodeData.includes('/wallet/')) {
          const parts = item.qrCodeData.split('/wallet/');
          token = parts[parts.length - 1];
        } else {
          token = generateSecureToken();
        }
      }
      return {
        id: item.id || `TD${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
        shopName: item.shopName || 'Unknown Shop',
        ownerName: item.ownerName || 'Unknown Owner',
        mobileNumber: item.mobileNumber || '0000000000',
        walletBalance: typeof item.walletBalance === 'number' ? item.walletBalance : 0,
        qrCodeData: item.qrCodeData || `https://teadrop.app/wallet/${token}`,
        createdAt: item.createdAt || new Date().toISOString(),
        walletToken: token
      };
    });
  };

  // Load state from localStorage on mount
  useEffect(() => {
    const savedCustomers = localStorage.getItem('teadrop_customers');
    const savedTransactions = localStorage.getItem('teadrop_transactions');

    if (savedCustomers && savedTransactions) {
      try {
        const parsedCustomers = JSON.parse(savedCustomers);
        const sanitized = sanitizeCustomers(parsedCustomers);
        setCustomers(sanitized);
        // Save back in case any customers were updated with generated walletTokens
        localStorage.setItem('teadrop_customers', JSON.stringify(sanitized));

        setTransactions(JSON.parse(savedTransactions));
      } catch (err) {
        console.error("Failed to parse saved TeaDrop localStorage database, resetting:", err);
        loadDefaultDataset();
      }
    } else {
      loadDefaultDataset();
    }

    // Capture /wallet/:token URL routing
    const path = window.location.pathname;
    const match = path.match(/^\/wallet\/([A-Z0-9a-z]+)/);
    if (match) {
      setWalletPortalToken(match[1]);
    }
  }, []);

  // Synchronize customers and computed stats to Firestore live
  useEffect(() => {
    if (customers.length > 0) {
      syncAllCustomersToFirestore(customers, transactions);
    }
  }, [customers, transactions]);

  const loadDefaultDataset = () => {
    const sanitized = sanitizeCustomers(INITIAL_CUSTOMERS);
    setCustomers(sanitized);
    setTransactions(INITIAL_TRANSACTIONS);
    localStorage.setItem('teadrop_customers', JSON.stringify(sanitized));
    localStorage.setItem('teadrop_transactions', JSON.stringify(INITIAL_TRANSACTIONS));
  };

  // State Mutators
  const handleAddCustomer = (newCustomer: Customer) => {
    const nextCustomers = [newCustomer, ...customers];
    setCustomers(nextCustomers);
    localStorage.setItem('teadrop_customers', JSON.stringify(nextCustomers));
  };

  const handleUpdateCustomer = (updatedCustomer: Customer) => {
    const nextCustomers = customers.map(c => c.id === updatedCustomer.id ? updatedCustomer : c);
    setCustomers(nextCustomers);
    localStorage.setItem('teadrop_customers', JSON.stringify(nextCustomers));
  };

  const handleAddTransaction = (newTxn: Transaction) => {
    const nextTxns = [newTxn, ...transactions];
    setTransactions(nextTxns);
    localStorage.setItem('teadrop_transactions', JSON.stringify(nextTxns));
  };

  const handleResetData = () => {
    if (window.confirm("Are you sure you want to reset all data back to the default sample dataset?")) {
      loadDefaultDataset();
    }
  };

  const handleImportCustomers = (importedList: Customer[]) => {
    const sanitized = sanitizeCustomers(importedList);
    setCustomers(sanitized);
    localStorage.setItem('teadrop_customers', JSON.stringify(sanitized));
    
    // Clear transactions or log a systemic sync transaction
    const syncTxn: Transaction = {
      id: `TXN-${Date.now()}`,
      customerId: 'TD-SYSTEM',
      customerName: 'System admin',
      shopName: 'TeaDrop Import Server',
      type: 'RECHARGE',
      amount: 0,
      timestamp: new Date().toISOString(),
      details: `Imported customer list backup containing ${sanitized.length} shops`
    };
    handleAddTransaction(syncTxn);
  };

  // Render read-only customer portal page if active
  if (walletPortalToken) {
    return (
      <CustomerWalletPortal
        token={walletPortalToken}
        onClose={() => {
          window.history.pushState({}, '', '/');
          setWalletPortalToken(null);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-200 flex flex-col font-sans selection:bg-amber-500/30 selection:text-amber-200 antialiased" id="teadrop_app_root">
      
      {/* Top Professional Header Bar */}
      <header className="bg-zinc-900/90 backdrop-blur-md border-b border-zinc-800/80 px-6 py-4 sticky top-0 z-30 shadow-md flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-amber-600 to-amber-800 rounded-xl flex items-center justify-center text-white shadow-[0_0_15px_rgba(245,158,11,0.25)] border border-amber-500/30">
            <Coffee className="h-5.5 w-5.5 text-amber-100" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm md:text-base font-bold tracking-tight text-white font-sans">TeaDrop Wallet Studio</h1>
              <span className="bg-amber-500/10 text-amber-400 text-[9px] font-bold px-2 py-0.5 rounded-full border border-amber-500/20 uppercase tracking-wider font-mono">
                SIMULATOR v1.0
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 font-medium">Professional client wallet ledger & QR terminal controller</p>
          </div>
        </div>

        {/* Small Screen Responsive Switch */}
        <div className="flex lg:hidden bg-zinc-800/60 p-1 rounded-xl border border-zinc-700/60" id="viewport_switcher">
          <button
            onClick={() => setWorkspaceTab('app')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              workspaceTab === 'app'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>Interactive App</span>
          </button>
          
          <button
            onClick={() => setWorkspaceTab('code')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              workspaceTab === 'code'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Code className="h-3.5 w-3.5" />
            <span>Flutter Code</span>
          </button>
        </div>

        {/* Desktop reset shortcut */}
        <div className="hidden lg:flex items-center gap-3">
          <button
            onClick={handleResetData}
            className="flex items-center gap-1.5 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white rounded-xl text-xs font-semibold transition shadow-sm"
          >
            <RefreshCw className="h-3.5 w-3.5 text-amber-500" />
            Reset Simulator DB
          </button>
        </div>
      </header>

      {/* Main Dual-Column Content */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 py-6 md:px-6 md:py-8 flex flex-col lg:flex-row gap-6 min-h-0">
        
        {/* LEFT COLUMN: The Interactive Material 3 App Simulator */}
        <section
          className={`flex-1 flex flex-col items-center justify-center shrink-0 ${
            workspaceTab === 'app' ? 'flex' : 'hidden lg:flex'
          }`}
          aria-label="TeaDrop Mobile Application Simulator"
        >
          {/* Quick info banner above phone */}
          <div className="w-full max-w-[420px] mb-4 bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4 text-xs leading-relaxed text-zinc-300 flex gap-3 shadow-md">
            <Info className="h-4.5 w-4.5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-zinc-100">Testing QR Orders & Scanner:</p>
              <ol className="list-decimal pl-4 mt-1.5 space-y-1 text-zinc-400">
                <li>Register a shop under <strong className="text-amber-400">Shops</strong> tab. It generates a unique Member ID.</li>
                <li>Go to <strong className="text-amber-400">Scan & Order</strong> and select a customer shop from the mock selector.</li>
                <li>Increment your desired tea types and click <strong className="text-amber-400">Confirm Order</strong>.</li>
                <li>Watch the balance deduct instantly, alerting you if it drops below ₹50!</li>
              </ol>
            </div>
          </div>

          <MobileSimulator
            customers={customers}
            transactions={transactions}
            onAddCustomer={handleAddCustomer}
            onUpdateCustomer={handleUpdateCustomer}
            onAddTransaction={handleAddTransaction}
            onResetData={handleResetData}
          />
        </section>

        {/* RIGHT COLUMN: The Developer Workspace and Flutter Exporter */}
        <section
          className={`flex-1 min-w-0 flex flex-col ${
            workspaceTab === 'code' ? 'flex' : 'hidden lg:flex'
          }`}
          aria-label="Flutter Developer Exporter"
        >
          <DeveloperExporter
            customers={customers}
            transactions={transactions}
            onImportCustomers={handleImportCustomers}
          />
        </section>

      </main>

      {/* Simple Footer */}
      <footer className="bg-zinc-900/50 border-t border-zinc-900 py-4 text-center text-[10.5px] text-zinc-500 shrink-0">
        <p className="flex items-center justify-center gap-1 font-mono">
          TeaDrop Wallet — Engineered beautifully with clean React & Material-3 Design. Made for the ultimate tea business administration.
        </p>
      </footer>

    </div>
  );
}
