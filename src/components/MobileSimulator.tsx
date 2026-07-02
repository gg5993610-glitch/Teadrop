/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Customer, TeaMenuItem, Transaction, OrderItem } from '../types';
import { DEFAULT_TEA_MENU } from '../mockData';
import { jsPDF } from 'jspdf';
import {
  Coffee, Sparkles, Leaf, Flame, LayoutDashboard, Users, QrCode,
  History, Plus, Search, Wallet, AlertTriangle, CheckCircle2, TrendingUp,
  LogOut, MapPin, User, Phone, ArrowRight, Lock, Camera, RotateCcw,
  Printer, Clock, RefreshCw, X, ArrowUpRight, ArrowDownLeft, WifiOff, Banknote, FileSpreadsheet, Database, Download, Upload
} from 'lucide-react';

interface MobileSimulatorProps {
  customers: Customer[];
  transactions: Transaction[];
  onAddCustomer: (customer: Customer) => void;
  onUpdateCustomer: (customer: Customer) => void;
  onAddTransaction: (transaction: Transaction) => void;
  onResetData: () => void;
}

export default function MobileSimulator({
  customers,
  transactions,
  onAddCustomer,
  onUpdateCustomer,
  onAddTransaction,
  onResetData
}: MobileSimulatorProps) {
  // Navigation & Authentication
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true); // Default logged in for demo convenience
  const [pin, setPin] = useState<string>('');
  const [pinError, setPinError] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'customers' | 'order' | 'ledger'>('dashboard');

  // Security and PIN config
  const [adminPin, setAdminPin] = useState<string>(() => localStorage.getItem('teadrop_admin_pin') || '1234');
  const [showPinChangeModal, setShowPinChangeModal] = useState<boolean>(false);
  const [currentPinInput, setCurrentPinInput] = useState<string>('');
  const [newPinInput, setNewPinInput] = useState<string>('');
  const [confirmNewPinInput, setConfirmNewPinInput] = useState<string>('');
  const [pinChangeError, setPinChangeError] = useState<string>('');

  // Offline Mode & Synchronization
  const [isOffline, setIsOffline] = useState<boolean>(() => localStorage.getItem('teadrop_offline_mode') === 'true');
  const [offlineQueue, setOfflineQueue] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('teadrop_offline_queue');
    return saved ? JSON.parse(saved) : [];
  });
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Payment Mode Option (WALLET vs CASH)
  const [paymentMode, setPaymentMode] = useState<'WALLET' | 'CASH'>('WALLET');

  // Bluetooth Thermal Printing Simulator States
  const [showBluetoothPrintHub, setShowBluetoothPrintHub] = useState<boolean>(false);
  const [printStatus, setPrintStatus] = useState<'idle' | 'connecting' | 'printing' | 'done'>('idle');
  const [pairedPrinters] = useState<string[]>(['TD-Thermal-M3 (58mm)', 'Deli-T58-M1', 'TeaDrop-Bluetooth-Print']);
  const [selectedPrinter, setSelectedPrinter] = useState<string>('');
  const [printProgress, setPrintProgress] = useState<number>(0);

  // Customer Management
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showRegisterModal, setShowRegisterModal] = useState<boolean>(false);
  const [newShopName, setNewShopName] = useState<string>('');
  const [newOwnerName, setNewOwnerName] = useState<string>('');
  const [newMobile, setNewMobile] = useState<string>('');

  // Recharge State
  const [showRechargeModal, setShowRechargeModal] = useState<boolean>(false);
  const [rechargeAmount, setRechargeAmount] = useState<string>('');
  const [customRechargeAmount, setCustomRechargeAmount] = useState<string>('');
  const [rechargeMethod, setRechargeMethod] = useState<'UPI' | 'CASH'>('UPI'); // Added UPI recharge selection
  const [upiTxnId, setUpiTxnId] = useState<string>('');

  // Interactive Analytics & Reports Tabs
  const [ledgerViewTab, setLedgerViewTab] = useState<'LEDGER' | 'REPORTS' | 'BACKUP'>('LEDGER');
  const [reportPeriod, setReportPeriod] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY'>('DAILY');

  // Thermal Printer Visual simulation paper roll
  const [isPaperPrinting, setIsPaperPrinting] = useState<boolean>(false);

  // Order & Scanner State
  const [scannedCustomerId, setScannedCustomerId] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanTarget, setScanTarget] = useState<'order' | 'view'>('order'); // 'order' for billing, 'view' for dossiers
  const [cameraPermission, setCameraPermission] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  const [orderCart, setOrderCart] = useState<{ [teaId: string]: number }>({});
  const [orderError, setOrderError] = useState<string | null>(null);
  const [selectedOrderCustomer, setSelectedOrderCustomer] = useState<Customer | null>(null);

  // Success Feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [selectedReceiptTxn, setSelectedReceiptTxn] = useState<Transaction | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Auto-clear toasts
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Handle Admin PIN verification (using adminPin)
  const handlePinSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (pin === adminPin) {
      setIsAuthenticated(true);
      setPinError(false);
      setPin('');
      triggerToast('Welcome Admin! Portal Unlocked.');
    } else {
      setPinError(true);
      setPin('');
      // Vibrate if API exists
      if (navigator.vibrate) navigator.vibrate(200);
    }
  };

  const toggleOfflineMode = () => {
    const next = !isOffline;
    setIsOffline(next);
    localStorage.setItem('teadrop_offline_mode', String(next));
    if (next) {
      triggerToast('Offline mode activated! Orders will save locally. 📱');
    } else {
      triggerToast('Back online! Syncing data... ☁️');
      handleSync();
    }
  };

  const handleSync = () => {
    if (offlineQueue.length === 0) {
      triggerToast('No pending offline orders to sync.');
      return;
    }
    setIsSyncing(true);
    setTimeout(() => {
      // Upload all queued transactions to the parent database
      offlineQueue.forEach(txn => {
        onAddTransaction(txn);
      });
      setOfflineQueue([]);
      localStorage.removeItem('teadrop_offline_queue');
      setIsSyncing(false);
      triggerToast(`☁️ Cloud Sync successful! Synchronized ${offlineQueue.length} orders.`);
    }, 1500);
  };

  const handleKeyPress = (num: string) => {
    if (pin.length < 4) {
      setPin(prev => prev + num);
      setPinError(false);
    }
  };

  const handleBackspace = () => {
    setPin(prev => prev.slice(0, -1));
  };

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
  };

  // Auto Sync on browser online status
  useEffect(() => {
    const goOnline = () => {
      setIsOffline(false);
      localStorage.setItem('teadrop_offline_mode', 'false');
      triggerToast('📶 Internet Detected! Auto-Syncing pending data...');
      
      // Auto-trigger sync if items in queue
      if (offlineQueue.length > 0) {
        setIsSyncing(true);
        setTimeout(() => {
          offlineQueue.forEach(txn => {
            onAddTransaction(txn);
          });
          setOfflineQueue([]);
          localStorage.removeItem('teadrop_offline_queue');
          setIsSyncing(false);
          triggerToast(`☁️ Auto-Sync completed! Synchronized ${offlineQueue.length} items.`);
        }, 1200);
      }
    };

    const goOffline = () => {
      setIsOffline(true);
      localStorage.setItem('teadrop_offline_mode', 'true');
      triggerToast('⚠️ Connection Lost. Local offline mode engaged.');
    };

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, [offlineQueue, onAddTransaction]);

  // Register Customer Shop
  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShopName || !newOwnerName || !newMobile) {
      alert('Please fill out all fields.');
      return;
    }

    // Auto increment ID TD001...
    const nextNum = customers.length > 0 
      ? Math.max(...customers.map(c => {
          const match = c.id.match(/TD(\d+)/);
          return match ? parseInt(match[1]) : 0;
        })) + 1
      : 1;
    const nextId = `TD${nextNum.toString().padStart(3, '0')}`;

    // Generate secure random alphanumeric wallet token
    const generateSecureToken = () => {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      let result = '';
      for (let i = 0; i < 10; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return result;
    };
    const secureToken = generateSecureToken();

    const newCustomer: Customer = {
      id: nextId,
      shopName: newShopName,
      ownerName: newOwnerName,
      mobileNumber: newMobile,
      walletBalance: 0,
      qrCodeData: `https://teadrop.app/wallet/${secureToken}`,
      createdAt: new Date().toISOString(),
      walletToken: secureToken
    };

    onAddCustomer(newCustomer);
    
    // Log registration transaction
    const logTxn: Transaction = {
      id: `TXN-${Date.now()}`,
      customerId: nextId,
      customerName: newOwnerName,
      shopName: newShopName,
      type: 'RECHARGE',
      amount: 0,
      timestamp: new Date().toISOString(),
      details: 'Registered Shop Account'
    };
    onAddTransaction(logTxn);

    // Reset fields
    setNewShopName('');
    setNewOwnerName('');
    setNewMobile('');
    setShowRegisterModal(false);
    triggerToast(`Registered Shop ${newShopName} (ID: ${nextId})`);
  };

  // Wallet Recharge Execution
  const executeRecharge = (amount: number) => {
    if (!selectedCustomer) return;
    if (amount <= 0) {
      alert('Please select or enter a valid recharge amount.');
      return;
    }

    const updated = {
      ...selectedCustomer,
      walletBalance: selectedCustomer.walletBalance + amount
    };
    onUpdateCustomer(updated);

    const cleanUpiId = upiTxnId.trim();
    const detailsStr = cleanUpiId 
      ? `Wallet recharged with ₹${amount} via ${rechargeMethod} (UPI Ref: ${cleanUpiId})`
      : `Wallet recharged with ₹${amount} via ${rechargeMethod}`;

    const rechargeTxn: Transaction = {
      id: `TXN-${Date.now()}`,
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.ownerName,
      shopName: selectedCustomer.shopName,
      type: 'RECHARGE',
      amount: amount,
      timestamp: new Date().toISOString(),
      details: detailsStr,
      upiTxnId: cleanUpiId || undefined
    };
    onAddTransaction(rechargeTxn);

    // Sync selected customer state
    setSelectedCustomer(updated);
    setShowRechargeModal(false);
    setRechargeAmount('');
    setCustomRechargeAmount('');
    setUpiTxnId('');
    triggerToast(`Successfully recharged ₹${amount} for ${selectedCustomer.shopName}!`);
  };

  // Helper to export clean Excel CSV reports
  const exportToExcel = (data: any[], filename: string, headers: string[]) => {
    try {
      const csvRows = [];
      csvRows.push(headers.map(h => `"${h.replace(/"/g, '""')}"`).join(','));
      
      data.forEach(item => {
        const row = headers.map(header => {
          const val = item[header] !== undefined && item[header] !== null ? item[header] : '';
          return `"${String(val).replace(/"/g, '""')}"`;
        });
        csvRows.push(row.join(','));
      });

      const csvContent = "\ufeff" + csvRows.join('\n'); // Add BOM for proper UTF-8 Excel parsing
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      triggerToast(`📊 Exported ${filename} successfully!`);
    } catch (err) {
      console.error("CSV Export failed:", err);
      alert("Failed to export data.");
    }
  };

  // Helper to generate and download professional PDF Invoice
  const generatePDFInvoice = (txn: Transaction) => {
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [80, 150] // Receipt standard width (58mm/80mm)
      });

      // Header Typography
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(191, 131, 22); // Amber 600 style
      doc.text("TEADROP SUPPLY CO.", 40, 12, { align: "center" });
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(100, 100, 100);
      doc.text("Premium Estate-Sourced Chai Supply", 40, 16, { align: "center" });
      doc.text(`Invoice Ref: ${txn.id}`, 40, 20, { align: "center" });
      doc.text(`Time: ${new Date(txn.timestamp).toLocaleString('en-IN')}`, 40, 24, { align: "center" });

      doc.setDrawColor(220, 220, 220);
      doc.line(8, 28, 72, 28);

      // Shop Information Card
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(30, 30, 30);
      doc.text("BILL TO / SHOP INFO", 8, 33);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.text(`Shop: ${txn.shopName}`, 8, 38);
      doc.text(`Client ID: ${txn.customerId}`, 8, 42);
      doc.text(`Owner: ${txn.customerName || 'N/A'}`, 8, 46);

      doc.line(8, 50, 72, 50);

      // Ledger Details or Order Table
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text("PARTICULARS", 8, 55);
      doc.text("QTY", 45, 55, { align: "center" });
      doc.text("RATE", 55, 55, { align: "center" });
      doc.text("TOTAL", 68, 55, { align: "center" });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      let y = 60;

      if (txn.items && txn.items.length > 0) {
        txn.items.forEach(item => {
          doc.text(item.teaName, 8, y);
          doc.text(`${item.quantity}`, 45, y, { align: "center" });
          doc.text(`Rs.${item.price}`, 55, y, { align: "center" });
          doc.text(`Rs.${item.quantity * item.price}`, 68, y, { align: "center" });
          y += 4.5;
        });
      } else {
        doc.text(txn.details, 8, y);
        y += 4.5;
      }

      doc.line(8, y + 1, 72, y + 1);

      // Total Summaries
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text("GRAND NET TOTAL:", 8, y + 6);
      doc.text(`Rs. ${txn.amount}.00`, 68, y + 6, { align: "center" });

      // Audit Notes
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(6.5);
      doc.setTextColor(130, 130, 130);
      doc.text("This invoice is digitally verified and synced automatically.", 40, y + 12, { align: "center" });
      doc.text("TeaDrop Wallet Ledger Platform © 2026", 40, y + 15, { align: "center" });

      doc.save(`teadrop_invoice_${txn.id}.pdf`);
      triggerToast("📄 PDF Invoice generated & downloaded successfully!");
    } catch (err) {
      console.error("PDF generation failed:", err);
      alert("Failed to export PDF Invoice client-side.");
    }
  };

  // Camera integration for high-fidelity scanning
  const startCameraScan = async () => {
    setIsScanning(true);
    setOrderError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraPermission('granted');
    } catch (err) {
      console.warn("Camera permission error or not available inside frame:", err);
      setCameraPermission('denied');
    }
  };

  const stopCameraScan = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsScanning(false);
  };

  // Handle scanning an ID
  const handleScannedResult = (id: string) => {
    const cust = customers.find(c => c.id === id);
    if (cust) {
      if (scanTarget === 'order') {
        setSelectedOrderCustomer(cust);
        setScannedCustomerId(id);
        stopCameraScan();
        triggerToast(`QR Scanned: ${cust.shopName}`);
      } else {
        // Direct shop open from top scanner!
        setSelectedCustomer(cust);
        setActiveTab('customers');
        stopCameraScan();
        triggerToast(`📷 Direct QR open: ${cust.shopName}`);
      }
    } else {
      setOrderError("Invalid TeaDrop QR Code!");
    }
  };

  // Add Item to Order Cart
  const handleQuantityChange = (teaId: string, delta: number) => {
    setOrderCart(prev => {
      const curr = prev[teaId] || 0;
      const next = Math.max(0, curr + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[teaId];
        return copy;
      }
      return { ...prev, [teaId]: next };
    });
  };

  // Calculate Cart Total Cost
  const getCartTotal = () => {
    return Object.entries(orderCart).reduce((sum: number, [teaId, qty]) => {
      const quantity = qty as number;
      const menuItem = DEFAULT_TEA_MENU.find(m => m.id === teaId);
      return sum + (menuItem ? menuItem.price * quantity : 0);
    }, 0);
  };

  const getCartCupsCount = () => {
    return Object.values(orderCart).reduce((sum: number, qty) => sum + (qty as number), 0);
  };

  // Place Order & Automatic Wallet Deduction
  const handlePlaceOrder = () => {
    if (!selectedOrderCustomer) {
      setOrderError("Please scan a QR or select a customer shop first.");
      return;
    }

    const totalCost = getCartTotal();
    if (totalCost <= 0) {
      setOrderError("Please add at least one tea item to your cart.");
      return;
    }

    // Build items payload
    const items: OrderItem[] = Object.entries(orderCart).map(([teaId, qty]) => {
      const menu = DEFAULT_TEA_MENU.find(m => m.id === teaId)!;
      return {
        teaId,
        teaName: menu.name,
        price: menu.price,
        quantity: qty as number
      };
    });

    const itemDetails = items.map(i => `${i.teaName} x${i.quantity}`).join(', ');
    const paymentDesc = paymentMode === 'CASH' ? 'Cash Payment' : 'Wallet Debit';

    // Verify balance if wallet payment
    if (paymentMode === 'WALLET' && selectedOrderCustomer.walletBalance < totalCost) {
      setOrderError(`Insufficient Wallet Balance! Required ₹${totalCost}, Available ₹${selectedOrderCustomer.walletBalance}.`);
      if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
      return;
    }

    // Update locally in state
    const updatedCustomer = {
      ...selectedOrderCustomer,
      walletBalance: paymentMode === 'WALLET' 
        ? selectedOrderCustomer.walletBalance - totalCost 
        : selectedOrderCustomer.walletBalance
    };

    // Log transaction model
    const orderTxn: Transaction = {
      id: `TXN-${Date.now()}`,
      customerId: selectedOrderCustomer.id,
      customerName: selectedOrderCustomer.ownerName,
      shopName: selectedOrderCustomer.shopName,
      type: 'ORDER',
      amount: totalCost,
      timestamp: new Date().toISOString(),
      details: `[${paymentDesc}] ${itemDetails}`,
      items: items
    };

    if (isOffline) {
      // Offline mode: save in local queue & update the customer locally
      const updatedQueue = [...offlineQueue, orderTxn];
      setOfflineQueue(updatedQueue);
      localStorage.setItem('teadrop_offline_queue', JSON.stringify(updatedQueue));
      
      onUpdateCustomer(updatedCustomer);
      
      // Success flow
      setOrderCart({});
      setSelectedOrderCustomer(updatedCustomer);
      setScannedCustomerId(null);
      setOrderError(null);
      setSelectedReceiptTxn(orderTxn);
      triggerToast("Offline Order saved locally (Stored locally) 📱");
    } else {
      // Online mode: normal update customer and add transaction
      onUpdateCustomer(updatedCustomer);
      onAddTransaction(orderTxn);

      // Success flow
      setOrderCart({});
      setSelectedOrderCustomer(updatedCustomer);
      setScannedCustomerId(null);
      setOrderError(null);
      setSelectedReceiptTxn(orderTxn);
      triggerToast(`Order Placed (${paymentDesc})!`);
    }
  };

  // Statistics for Dashboard (Calculated in real-time)
  const getDashboardStats = () => {
    const today = new Date().toDateString();
    
    // Filter today's orders (including offline queued orders)
    const combinedOrders = [
      ...transactions,
      ...offlineQueue
    ];

    const todayOrders = combinedOrders.filter(t => 
      t.type === 'ORDER' && new Date(t.timestamp).toDateString() === today
    );

    const todaySales = todayOrders.reduce((sum, t) => sum + t.amount, 0);

    const totalCupsSold = todayOrders.reduce((sum, t) => {
      if (t.items) {
        return sum + t.items.reduce((itemSum, item) => itemSum + item.quantity, 0);
      }
      return sum;
    }, 0);

    const totalWalletCollection = customers.reduce((sum, c) => sum + c.walletBalance, 0);

    const lowBalanceCount = customers.filter(c => c.walletBalance < 50).length;

    return {
      todaySales,
      totalCupsSold,
      totalWalletCollection,
      lowBalanceCount
    };
  };

  const stats = getDashboardStats();

  // Search Filtered Customers
  const filteredCustomers = customers.filter(c => {
    const q = searchQuery.toLowerCase();
    return c.shopName.toLowerCase().includes(q) ||
           c.ownerName.toLowerCase().includes(q) ||
           c.id.toLowerCase().includes(q) ||
           c.mobileNumber.includes(q);
  });

  const lowBalanceList = customers.filter(c => c.walletBalance < 50);

  // Daily report compiling tea-wise breakdown (including offline queue)
  const getDailyReportData = () => {
    const today = new Date().toDateString();
    const combinedOrders = [
      ...transactions,
      ...offlineQueue
    ];
    const todayOrders = combinedOrders.filter(t => 
      t.type === 'ORDER' && new Date(t.timestamp).toDateString() === today
    );

    const breakdown: { [teaId: string]: { name: string, cups: number, revenue: number, color: string } } = {
      tea_reg: { name: 'Regular Tea', cups: 0, revenue: 0, color: 'bg-amber-100 text-amber-800 border-amber-200' },
      tea_adrak: { name: 'Adrak Tea', cups: 0, revenue: 0, color: 'bg-orange-100 text-orange-800 border-orange-200' },
      tea_elaichi: { name: 'Elaichi Tea', cups: 0, revenue: 0, color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
      tea_kesar: { name: 'Kesar Elaichi', cups: 0, revenue: 0, color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
    };

    todayOrders.forEach(t => {
      if (t.items) {
        t.items.forEach(item => {
          if (breakdown[item.teaId]) {
            breakdown[item.teaId].cups += item.quantity;
            breakdown[item.teaId].revenue += item.price * item.quantity;
          }
        });
      }
    });

    return Object.values(breakdown);
  };

  const getAnalyticsData = (period: 'DAILY' | 'WEEKLY' | 'MONTHLY') => {
    const orderTxns = transactions.filter(t => t.type === 'ORDER');
    const rechargeTxns = transactions.filter(t => t.type === 'RECHARGE');
    
    let filteredOrders = [...orderTxns];
    let filteredRecharges = [...rechargeTxns];
    const now = new Date();

    let labels: string[] = [];
    let dataPoints: number[] = [];

    if (period === 'DAILY') {
      // Last 7 days
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const dayStr = d.toLocaleDateString([], { weekday: 'short' });
        labels.push(dayStr);

        const dayOrders = orderTxns.filter(t => {
          const tDate = new Date(t.timestamp);
          return tDate.toDateString() === d.toDateString();
        });
        const sum = dayOrders.reduce((acc, t) => acc + t.amount, 0);
        dataPoints.push(sum);
      }
      filteredOrders = orderTxns.filter(t => new Date(t.timestamp).getTime() >= now.getTime() - 7 * 24 * 60 * 60 * 1000);
      filteredRecharges = rechargeTxns.filter(t => new Date(t.timestamp).getTime() >= now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (period === 'WEEKLY') {
      // Last 4 weeks
      for (let i = 3; i >= 0; i--) {
        const start = new Date();
        start.setDate(now.getDate() - (i + 1) * 7);
        const end = new Date();
        end.setDate(now.getDate() - i * 7);

        labels.push(`Wk -${i}`);
        const weekOrders = orderTxns.filter(t => {
          const tTime = new Date(t.timestamp).getTime();
          return tTime >= start.getTime() && tTime < end.getTime();
        });
        const sum = weekOrders.reduce((acc, t) => acc + t.amount, 0);
        dataPoints.push(sum);
      }
      filteredOrders = orderTxns.filter(t => new Date(t.timestamp).getTime() >= now.getTime() - 28 * 24 * 60 * 60 * 1000);
      filteredRecharges = rechargeTxns.filter(t => new Date(t.timestamp).getTime() >= now.getTime() - 28 * 24 * 60 * 60 * 1000);
    } else {
      // Last 6 months
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthLabel = d.toLocaleDateString([], { month: 'short' });
        labels.push(monthLabel);

        const monthOrders = orderTxns.filter(t => {
          const tDate = new Date(t.timestamp);
          return tDate.getMonth() === d.getMonth() && tDate.getFullYear() === d.getFullYear();
        });
        const sum = monthOrders.reduce((acc, t) => acc + t.amount, 0);
        dataPoints.push(sum);
      }
      filteredOrders = orderTxns.filter(t => new Date(t.timestamp).getTime() >= now.getTime() - 180 * 24 * 60 * 60 * 1000);
      filteredRecharges = rechargeTxns.filter(t => new Date(t.timestamp).getTime() >= now.getTime() - 180 * 24 * 60 * 60 * 1000);
    }

    const totalRevenue = filteredOrders.reduce((sum, t) => sum + t.amount, 0);
    const totalRecharges = filteredRecharges.reduce((sum, t) => sum + t.amount, 0);
    
    const totalCups = filteredOrders.reduce((sum, t) => {
      if (t.items) {
        return sum + t.items.reduce((acc, item) => acc + item.quantity, 0);
      }
      return sum;
    }, 0);

    const transactionCount = filteredOrders.length;
    const avgTicketValue = transactionCount > 0 ? Math.round(totalRevenue / transactionCount) : 0;

    // Tea types breakdown
    const teaBreakdown: { [name: string]: { cups: number, revenue: number } } = {
      'Regular Tea': { cups: 0, revenue: 0 },
      'Adrak Tea': { cups: 0, revenue: 0 },
      'Elaichi Tea': { cups: 0, revenue: 0 },
      'Kesar Elaichi Tea': { cups: 0, revenue: 0 },
    };

    filteredOrders.forEach(t => {
      if (t.items) {
        t.items.forEach(item => {
          if (teaBreakdown[item.teaName]) {
            teaBreakdown[item.teaName].cups += item.quantity;
            teaBreakdown[item.teaName].revenue += item.quantity * item.price;
          } else {
            teaBreakdown[item.teaName] = { cups: item.quantity, revenue: item.quantity * item.price };
          }
        });
      }
    });

    return {
      labels,
      dataPoints,
      totalRevenue,
      totalRecharges,
      totalCups,
      avgTicketValue,
      transactionCount,
      teaBreakdown: Object.entries(teaBreakdown).map(([name, val]) => ({ name, ...val })),
    };
  };

  return (
    <div className="relative mx-auto w-full max-w-[420px] aspect-[9/19.5] bg-zinc-900 rounded-[54px] p-3 shadow-2xl border-4 border-zinc-800 ring-12 ring-zinc-950/40 overflow-hidden flex flex-col select-none" id="android_simulator_frame">
      {/* Phone Ear Speaker & Punch Hole Camera */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-zinc-900 rounded-b-2xl z-50 flex items-center justify-center gap-4">
        <div className="w-10 h-1 bg-zinc-800 rounded-full"></div>
        <div className="w-3.5 h-3.5 bg-zinc-950 rounded-full border-2 border-zinc-800"></div>
      </div>

      {/* Internal Phone Viewport Container */}
      <div className="flex-1 rounded-[42px] bg-zinc-900 relative overflow-hidden flex flex-col">
        {/* Status Bar */}
        <div className="h-9 pt-2 px-6 flex items-center justify-between text-zinc-400 font-sans text-[11px] bg-zinc-900/60 backdrop-blur-md shrink-0 z-40 border-b border-zinc-800/40">
          <span className="font-mono font-medium tracking-tight">12:45 PM</span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleOfflineMode}
              className={`text-[9px] font-bold px-2 py-0.5 rounded-full border font-mono transition-all cursor-pointer select-none active:scale-95 flex items-center gap-1.5 ${
                isOffline 
                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/30' 
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              <div className={`w-1.5 h-1.5 rounded-full ${isOffline ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`}></div>
              {isOffline ? 'OFFLINE' : 'ONLINE'}
            </button>
            <div className="w-4 h-2.5 border border-zinc-600 rounded-sm relative p-0.5 flex items-center">
              <div className="h-full w-3/4 bg-emerald-500 rounded-2xs"></div>
              <div className="absolute top-0.5 -right-1 w-0.5 h-1.5 bg-zinc-600 rounded-r-3xs"></div>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* VIEW 1: AUTHENTICATION LOCK */}
        {/* ========================================================= */}
        {!isAuthenticated ? (
          <div className="flex-1 flex flex-col justify-between p-6 bg-zinc-950 text-zinc-100 z-50 font-sans" id="lock_screen">
            <div className="text-center mt-8">
              <div className="w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center mx-auto border border-amber-500/25 mb-4 shadow-[0_0_20px_rgba(245,158,11,0.15)]">
                <Coffee className="h-8 w-8 text-amber-500 animate-pulse" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-white">TeaDrop Wallet</h1>
              <p className="text-xs text-zinc-400 mt-1 font-mono">ADMIN SYSTEM (PIN: {adminPin})</p>
            </div>

            <div className="flex flex-col items-center">
              {/* PIN Bubbles */}
              <div className="flex gap-4 justify-center mb-6">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`w-4 h-4 rounded-full border-2 transition-all duration-200 ${
                      pin.length > idx
                        ? 'bg-amber-500 border-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)] scale-110'
                        : pinError
                        ? 'border-red-500 bg-red-500/25'
                        : 'border-zinc-700 bg-zinc-900/50'
                    }`}
                  ></div>
                ))}
              </div>

              {pinError && (
                <p className="text-red-400 text-xs font-semibold mb-4 animate-bounce">
                  Incorrect PIN! Please try again.
                </p>
              )}

              {/* Custom Number Pad */}
              <div className="grid grid-cols-3 gap-y-3 gap-x-5 w-full max-w-[260px]">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                  <button
                    key={num}
                    onClick={() => handleKeyPress(num)}
                    className="w-14 h-14 rounded-full bg-zinc-900 hover:bg-zinc-800 active:bg-amber-500/25 text-lg font-bold flex items-center justify-center transition border border-zinc-800/40 text-white"
                  >
                    {num}
                  </button>
                ))}
                <button
                  onClick={() => setPin('')}
                  className="w-14 h-14 text-zinc-400 hover:text-zinc-200 text-xs font-medium flex items-center justify-center transition"
                >
                  Clear
                </button>
                <button
                  onClick={() => handleKeyPress('0')}
                  className="w-14 h-14 rounded-full bg-zinc-900 hover:bg-zinc-800 active:bg-amber-500/25 text-lg font-bold flex items-center justify-center transition border border-zinc-800/40 text-white"
                >
                  0
                </button>
                <button
                  onClick={handleBackspace}
                  className="w-14 h-14 text-zinc-400 hover:text-zinc-200 text-xs font-medium flex items-center justify-center transition"
                >
                  Delete
                </button>
              </div>
            </div>

            {/* Quick action for easy testing */}
            <div className="text-center">
              <button
                onClick={() => {
                  setPin(adminPin);
                  setTimeout(() => {
                    setIsAuthenticated(true);
                    triggerToast('Logged in as Admin');
                  }, 200);
                }}
                className="text-xs text-amber-500/80 hover:text-amber-400 font-semibold underline underline-offset-4 font-mono"
              >
                AUTOFILL DEMO PIN ({adminPin})
              </button>
            </div>
          </div>
        ) : (
          /* ========================================================= */
          /* LOGGED IN WORKSPACE CONTAINER */
          /* ========================================================= */
          <div className="flex-1 flex flex-col min-h-0 bg-zinc-950 relative font-sans text-zinc-200">
            {/* Header branding */}
            <div className="bg-zinc-900 text-white px-5 pt-3 pb-4 shrink-0 flex items-center justify-between border-b border-zinc-800 shadow-sm relative">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-amber-500/10 rounded-xl flex items-center justify-center border border-amber-500/20">
                  <Coffee className="h-4.5 w-4.5 text-amber-400" />
                </div>
                <div>
                  <h1 className="text-xs font-bold tracking-tight text-white">TeaDrop Wallet</h1>
                  <span className="text-[9px] text-zinc-400 font-semibold block font-mono uppercase tracking-wide">Merchant Admin</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={onResetData}
                  title="Reset Sample Data"
                  className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-750 text-zinc-300 transition"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-amber-400" />
                </button>
                <button
                  onClick={() => setIsAuthenticated(false)}
                  title="Lock Portal"
                  className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-750 text-zinc-300 transition"
                >
                  <LogOut className="h-3.5 w-3.5 text-red-400" />
                </button>
              </div>
            </div>

            {/* Content Switch Panel */}
            <div className="flex-1 overflow-y-auto px-4 py-4 min-h-0 bg-zinc-950">
              
              {/* TOAST SYSTEM */}
              {toastMessage && (
                <div className="fixed top-14 left-1/2 -translate-x-1/2 w-5/6 max-w-[320px] bg-zinc-900 text-zinc-100 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-2xl flex items-center gap-2 border border-zinc-800 z-50 animate-bounce">
                  <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
                  <span>{toastMessage}</span>
                </div>
              )}

              {/* ========================================================= */}
              {/* TAB 1: DASHBOARD VIEW */}
              {/* ========================================================= */}
              {activeTab === 'dashboard' && (
                <div className="space-y-4 animate-fade-in" id="dashboard_tab">
                  {/* Security Settings & Offline Status */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowPinChangeModal(true)}
                      className="flex-1 py-2 px-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-850 rounded-xl text-[10px] font-bold text-amber-400 flex items-center justify-center gap-1.5 transition font-mono cursor-pointer"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Change Admin PIN
                    </button>
                    <button
                      onClick={toggleOfflineMode}
                      className={`flex-1 py-2 px-3 border rounded-xl text-[10px] font-bold flex items-center justify-center gap-1.5 transition font-mono cursor-pointer ${
                        isOffline 
                          ? 'bg-amber-500/10 hover:bg-amber-500/15 border-amber-500/20 text-amber-400' 
                          : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-850 text-zinc-400'
                      }`}
                    >
                      <WifiOff className="h-3.5 w-3.5" />
                      {isOffline ? 'Go Online' : 'Go Offline'}
                    </button>
                  </div>

                  {/* Offline Warning & Sync Banner */}
                  {(isOffline || offlineQueue.length > 0) && (
                    <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-left space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
                          <AlertTriangle className="h-4 w-4 text-amber-400" />
                          {isOffline ? 'Offline Mode Active' : 'Offline Queue Pending'}
                        </span>
                        {offlineQueue.length > 0 && (
                          <span className="text-[9px] bg-amber-500 text-zinc-950 font-bold px-1.5 py-0.5 rounded font-mono">
                            {offlineQueue.length} pending
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-zinc-300 leading-relaxed font-sans">
                        {isOffline 
                          ? "Transactions are saved locally on this terminal and will sync automatically when you reconnect." 
                          : "You have offline transactions saved. Sync them to update the master ledger."
                        }
                      </p>
                      {offlineQueue.length > 0 && (
                        <button
                          onClick={handleSync}
                          disabled={isSyncing}
                          className="w-full py-1.5 bg-amber-500 hover:bg-amber-600 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed text-zinc-950 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1.5 transition font-mono border border-amber-500/10 cursor-pointer shadow-sm"
                        >
                          {isSyncing ? (
                            <>
                              <RefreshCw className="h-3 w-3 animate-spin" />
                              Syncing transactions...
                            </>
                          ) : (
                            <>
                              <RefreshCw className="h-3 w-3 text-zinc-950" />
                              Cloud Sync ({offlineQueue.length} Orders)
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-zinc-900 rounded-2xl p-3.5 border border-zinc-800 shadow-sm flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider font-mono">Today's Sales</span>
                        <div className="w-6 h-6 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400 border border-amber-500/20">
                          <TrendingUp className="h-3.5 w-3.5" />
                        </div>
                      </div>
                      <div className="mt-2.5">
                        <span className="text-lg font-bold text-white font-mono">₹{stats.todaySales}</span>
                        <p className="text-[9px] text-emerald-400 font-semibold mt-0.5 font-mono">Updated live</p>
                      </div>
                    </div>

                    <div className="bg-zinc-900 rounded-2xl p-3.5 border border-zinc-800 shadow-sm flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider font-mono">Cups Sold</span>
                        <div className="w-6 h-6 rounded-lg bg-orange-500/10 flex items-center justify-center text-orange-400 border border-orange-500/20">
                          <Coffee className="h-3.5 w-3.5" />
                        </div>
                      </div>
                      <div className="mt-2.5">
                        <span className="text-lg font-bold text-white font-mono">{stats.totalCupsSold}</span>
                        <p className="text-[9px] text-zinc-500 font-medium mt-0.5">Cups delivered</p>
                      </div>
                    </div>

                    <div className="bg-zinc-900 rounded-2xl p-3.5 border border-zinc-800 shadow-sm flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider font-mono">Wallet Deposits</span>
                        <div className="w-6 h-6 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 border border-emerald-500/20">
                          <Wallet className="h-3.5 w-3.5" />
                        </div>
                      </div>
                      <div className="mt-2.5">
                        <span className="text-lg font-bold text-white font-mono">₹{stats.totalWalletCollection}</span>
                        <p className="text-[9px] text-zinc-500 font-medium mt-0.5">Total deposits</p>
                      </div>
                    </div>

                    <div className="bg-zinc-900 rounded-2xl p-3.5 border border-zinc-800 shadow-sm flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider font-mono">Low Bal Shops</span>
                        <div className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs border ${stats.lowBalanceCount > 0 ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-zinc-800 text-zinc-400 border-zinc-700/50'}`}>
                          {stats.lowBalanceCount}
                        </div>
                      </div>
                      <div className="mt-2.5">
                        <span className={`text-lg font-bold font-mono ${stats.lowBalanceCount > 0 ? 'text-red-400' : 'text-white'}`}>{stats.lowBalanceCount}</span>
                        <p className="text-[9px] text-zinc-500 font-medium mt-0.5">Below ₹50 alert</p>
                      </div>
                    </div>
                  </div>

                  {/* Low Balance Alert Banner */}
                  {stats.lowBalanceCount > 0 && (
                    <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-3.5 flex items-start gap-3">
                      <div className="w-8 h-8 rounded-xl bg-red-500/10 flex items-center justify-center text-red-400 shrink-0 mt-0.5 border border-red-500/10">
                        <AlertTriangle className="h-4.5 w-4.5" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xs font-bold text-red-400">Critical Low Balance Warning</h3>
                        <p className="text-[10px] text-zinc-400 leading-relaxed mt-0.5">
                          {stats.lowBalanceCount} shops need dynamic recharges to secure upcoming tea order flows.
                        </p>
                        <div className="mt-2.5 space-y-1.5">
                          {lowBalanceList.map(c => (
                            <div key={c.id} className="flex items-center justify-between bg-zinc-900/80 hover:bg-zinc-900 rounded-xl px-2.5 py-1.5 text-[10px] border border-red-500/10 transition">
                              <span className="font-semibold text-zinc-300 font-mono">{c.shopName}</span>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-red-400 font-mono">₹{c.walletBalance}</span>
                                <button
                                  onClick={() => {
                                    setSelectedCustomer(c);
                                    setShowRechargeModal(true);
                                  }}
                                  className="px-2 py-0.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-[8px] font-bold uppercase tracking-wider"
                                >
                                  Recharge
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tea Menu Preview Card */}
                  <div className="bg-zinc-900 rounded-2xl p-4 border border-zinc-800 shadow-sm">
                    <div className="flex items-center justify-between mb-3 border-b border-zinc-800 pb-2.5">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Active Tea Menu</h3>
                      <span className="text-[9px] bg-amber-500/10 text-amber-400 font-bold px-2.5 py-0.5 rounded-full border border-amber-500/10 font-mono">Standard Rates</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {DEFAULT_TEA_MENU.map((item) => {
                        const IconComponent = item.id === 'tea_reg' ? Coffee : item.id === 'tea_adrak' ? Sparkles : item.id === 'tea_elaichi' ? Leaf : Flame;
                        return (
                           <div key={item.id} className="flex items-center gap-2.5 p-2 bg-zinc-950/40 rounded-xl border border-zinc-800/60">
                            <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400 shrink-0 border border-amber-500/10">
                              <IconComponent className="h-4.5 w-4.5" />
                            </div>
                            <div>
                              <p className="text-[10px] font-bold text-zinc-200 leading-tight">{item.name}</p>
                              <span className="text-[10px] font-bold text-amber-400 font-mono">₹{item.price} <span className="text-[8px] text-zinc-500 font-normal">/ cup</span></span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quick Action Cards */}
                  <div className="space-y-2">
                    <button
                      onClick={() => setActiveTab('order')}
                      className="w-full flex items-center justify-between p-3.5 bg-gradient-to-r from-amber-600 to-amber-750 hover:from-amber-650 hover:to-amber-800 text-white rounded-2xl shadow-lg transition-all border border-amber-500/25 cursor-pointer active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center border border-white/10">
                          <QrCode className="h-5 w-5 text-amber-100" />
                        </div>
                        <div className="text-left">
                          <h4 className="text-xs font-bold">New Tea Supply Order</h4>
                          <p className="text-[10px] text-amber-100/70 mt-0.5 font-sans">Scan Shop QR & place instant order</p>
                        </div>
                      </div>
                      <ArrowRight className="h-4.5 w-4.5 text-amber-200" />
                    </button>

                    <button
                      onClick={() => {
                        setActiveTab('customers');
                        setShowRegisterModal(true);
                      }}
                      className="w-full flex items-center justify-between p-3.5 bg-zinc-900 hover:bg-zinc-850 text-zinc-200 rounded-2xl border border-zinc-800 shadow-sm transition-all cursor-pointer active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-zinc-800 flex items-center justify-center text-zinc-300 border border-zinc-700/50">
                          <Plus className="h-5 w-5" />
                        </div>
                        <div className="text-left">
                          <h4 className="text-xs font-bold">Register Customer Shop</h4>
                          <p className="text-[10px] text-zinc-400 mt-0.5 font-sans">Generate customized TD customer IDs</p>
                        </div>
                      </div>
                      <ArrowRight className="h-4.5 w-4.5 text-zinc-500" />
                    </button>
                  </div>
                </div>
              )}

              {/* ========================================================= */}
              {/* TAB 2: SHOP / CUSTOMERS VIEW */}
              {/* ========================================================= */}
              {activeTab === 'customers' && (
                <div className="space-y-4 animate-fade-in" id="customers_tab">
                  {/* Search Bar & Register CTA */}
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 flex items-center gap-2 shadow-sm">
                      <Search className="h-4 w-4 text-zinc-400 shrink-0" />
                      <input
                        type="text"
                        placeholder="Search Shop, Owner, ID..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full text-xs bg-transparent focus:outline-hidden text-white placeholder-zinc-500"
                        id="customer_search_input"
                      />
                      {searchQuery && (
                        <button onClick={() => setSearchQuery('')} className="text-zinc-400 hover:text-zinc-200">
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    <button
                      onClick={() => setShowRegisterModal(true)}
                      className="bg-amber-600 hover:bg-amber-700 text-white p-2.5 rounded-xl shadow-md transition shrink-0 border border-amber-500/20 cursor-pointer"
                      title="Add Customer"
                      id="register_shop_btn"
                    >
                      <Plus className="h-4.5 w-4.5" />
                    </button>
                  </div>

                  {/* QR Scan to Open CTA */}
                  <button
                    onClick={() => {
                      setScanTarget('view');
                      setActiveTab('order');
                      startCameraScan();
                      triggerToast('📷 Camera scanner activated. Scan a Shop QR to open details.');
                    }}
                    className="w-full py-2 bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/20 rounded-xl text-[10px] font-bold text-amber-400 flex items-center justify-center gap-2 transition font-mono cursor-pointer shadow-xs active:scale-99"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    📷 Scan QR to Open Shop
                  </button>

                  {/* Customer Cards List */}
                  <div className="space-y-2.5">
                    {filteredCustomers.length === 0 ? (
                      <div className="text-center py-8 bg-zinc-900 rounded-2xl border border-zinc-800 p-5">
                        <Users className="h-10 w-10 text-zinc-600 mx-auto mb-2 animate-pulse" />
                        <h4 className="text-xs font-bold text-zinc-300">No Customers Found</h4>
                        <p className="text-[10px] text-zinc-500 mt-1">Try refining your search keyword or register a new tea shop.</p>
                      </div>
                    ) : (
                      filteredCustomers.map(customer => {
                        const isLow = customer.walletBalance < 50;
                        return (
                          <div
                            key={customer.id}
                            onClick={() => setSelectedCustomer(customer)}
                            className={`p-3.5 rounded-2xl border transition-all text-left cursor-pointer ${
                              selectedCustomer?.id === customer.id
                                ? 'bg-amber-500/10 border-amber-500/40 shadow-md'
                                : 'bg-zinc-900 hover:bg-zinc-850 border-zinc-800 shadow-sm'
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <h4 className="text-xs font-bold text-white leading-tight">{customer.shopName}</h4>
                                  <span className="text-[9px] bg-zinc-800 text-amber-400 font-mono font-bold px-1.5 py-0.5 rounded border border-zinc-700/50">
                                    {customer.id}
                                  </span>
                                </div>
                                <div className="flex flex-col gap-0.5 mt-2.5 text-[10px] text-zinc-400 font-sans">
                                  <span className="flex items-center gap-1.5"><User className="h-3 w-3 text-zinc-500" /> {customer.ownerName}</span>
                                  <span className="flex items-center gap-1.5"><Phone className="h-3 w-3 text-zinc-500" /> {customer.mobileNumber}</span>
                                </div>
                              </div>

                              <div className="text-right">
                                <span className={`text-xs font-bold font-mono ${isLow ? 'text-red-400' : 'text-zinc-100'}`}>
                                  ₹{customer.walletBalance}
                                </span>
                                {isLow ? (
                                  <span className="block text-[8px] bg-red-500/10 text-red-400 border border-red-500/25 font-bold px-1.5 py-0.5 rounded-full mt-2 uppercase tracking-wide">Low Balance</span>
                                ) : (
                                  <span className="block text-[8px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold px-1.5 py-0.5 rounded-full mt-2 text-center uppercase tracking-wide">Active</span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* CUSTOMER DETAIL VIEW DRAWER */}
                  {selectedCustomer && (
                    <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-4 space-y-4 shadow-lg animate-fade-in">
                      <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                        <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider font-mono">Customer Dossier</h3>
                        <button
                          onClick={() => setSelectedCustomer(null)}
                          className="text-zinc-500 hover:text-zinc-300 cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Dossier contents */}
                      <div className="flex flex-col items-center text-center">
                        {/* High fidelity QR display using qrserver.com */}
                        <div className="w-36 h-36 bg-white p-2.5 rounded-2xl border border-zinc-700 shadow-md flex items-center justify-center relative group">
                          <img
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&color=09090b&data=${encodeURIComponent('https://teadrop.app/wallet/' + (selectedCustomer.walletToken || ''))}`}
                            alt="QR Code"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain rounded-md"
                          />
                        </div>
                        <p className="text-[10px] text-amber-400 font-mono tracking-widest mt-2.5">SECURE PORTAL WALLET</p>
                        
                        <p className="text-[9px] text-zinc-500 font-mono mt-1 break-all px-4 max-w-full select-all">
                          https://teadrop.app/wallet/{selectedCustomer.walletToken}
                        </p>

                        <a
                          href={`${window.location.origin}/wallet/${selectedCustomer.walletToken}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 px-3.5 py-2 bg-amber-600/10 hover:bg-amber-600/15 border border-amber-500/25 rounded-xl text-[10px] font-bold text-amber-400 flex items-center gap-1.5 transition active:scale-98 shadow-sm cursor-pointer"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5 text-amber-400" />
                          Open Live Web Portal
                        </a>

                        <div className="mt-3">
                          <h4 className="text-sm font-bold text-white">{selectedCustomer.shopName}</h4>
                          <span className="text-[10px] text-zinc-400">Owner: {selectedCustomer.ownerName}</span>
                        </div>

                        {/* Balance display */}
                        <div className="w-full bg-zinc-950/40 rounded-xl p-3 border border-zinc-850 flex items-center justify-between mt-4">
                          <div className="text-left">
                            <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider font-mono">Wallet Balance</span>
                            <p className={`text-sm font-bold font-mono ${selectedCustomer.walletBalance < 50 ? 'text-red-400' : 'text-emerald-400'}`}>₹{selectedCustomer.walletBalance}</p>
                          </div>
                          
                          <button
                            onClick={() => setShowRechargeModal(true)}
                            className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition border border-amber-500/10 shadow-md cursor-pointer"
                          >
                            <Wallet className="h-3.5 w-3.5 text-amber-100" />
                            Recharge Wallet
                          </button>
                        </div>

                        {/* Customer-wise Ledger History */}
                        <div className="w-full mt-4 text-left border-t border-zinc-800 pt-3.5">
                          <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider block font-mono mb-2">📊 Shop Activity Ledger</span>
                          <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                            {(() => {
                              const shopTxns = [
                                ...transactions,
                                ...offlineQueue
                              ].filter(t => t.customerId === selectedCustomer.id);

                              if (shopTxns.length === 0) {
                                return <p className="text-[9px] text-zinc-500 italic py-2 text-center">No transactions recorded for this shop.</p>;
                              }

                              return shopTxns.map(txn => {
                                const isRecharge = txn.type === 'RECHARGE';
                                const isCash = txn.details.includes('[Cash Payment]');
                                return (
                                  <div key={txn.id} className="p-2 bg-zinc-950/45 rounded-lg border border-zinc-850 flex items-center justify-between text-[10px]">
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5">
                                        <span className={`text-[7px] px-1 py-0.5 rounded-sm uppercase tracking-wider font-bold font-mono ${isRecharge ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/10' : isCash ? 'bg-zinc-500/15 text-zinc-400 border border-zinc-500/10' : 'bg-amber-500/15 text-amber-400 border border-amber-500/10'}`}>
                                          {isRecharge ? 'RECHARGE' : isCash ? 'CASH' : 'WALLET'}
                                        </span>
                                      </div>
                                      <p className="text-[9px] text-zinc-300 mt-1 truncate max-w-[180px]">{txn.details.replace('[Cash Payment]', '').replace('[Wallet Debit]', '')}</p>
                                      <span className="text-[8px] text-zinc-500 block mt-0.5">{new Date(txn.timestamp).toLocaleDateString()} {new Date(txn.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                    </div>
                                    <div className="text-right pl-1 shrink-0 font-mono font-bold">
                                      <span className={isRecharge ? 'text-emerald-400' : isCash ? 'text-zinc-400' : 'text-amber-400'}>
                                        {isRecharge ? '+' : '-'}₹{txn.amount}
                                      </span>
                                    </div>
                                  </div>
                                );
                              });
                            })()}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ========================================================= */}
              {/* TAB 3: ORDER VIEW (SCAN & BILL) */}
              {/* ========================================================= */}
              {activeTab === 'order' && (
                <div className="space-y-4 animate-fade-in" id="order_tab">
                  {/* SCANNER SIMULATOR WINDOW */}
                  <div className="bg-zinc-950 rounded-2xl overflow-hidden border border-zinc-800 relative aspect-video flex flex-col items-center justify-center text-zinc-300">
                    {isScanning ? (
                      <div className="absolute inset-0 flex flex-col">
                        {cameraPermission === 'granted' ? (
                          <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="flex-1 flex flex-col items-center justify-center bg-zinc-900 text-center p-4">
                            <Camera className="h-8 w-8 text-amber-500 mb-2 animate-pulse" />
                            <p className="text-[10px] text-zinc-400 leading-normal font-sans px-4">
                              Live camera feed initialized. (Permission blockages within iframe may fallback to selector below).
                            </p>
                          </div>
                        )}

                        {/* Scanner scan lines / overlays */}
                        <div className="absolute inset-0 border-2 border-amber-500/20 pointer-events-none flex flex-col justify-between p-4">
                          <div className="flex justify-between">
                            <div className="w-4 h-4 border-t-2 border-l-2 border-amber-500"></div>
                            <div className="w-4 h-4 border-t-2 border-r-2 border-amber-500"></div>
                          </div>
                          {/* Translucent scan laser line */}
                          <div className="w-full h-0.5 bg-amber-500/85 animate-pulse"></div>
                          <div className="flex justify-between">
                            <div className="w-4 h-4 border-b-2 border-l-2 border-amber-500"></div>
                            <div className="w-4 h-4 border-b-2 border-r-2 border-amber-500"></div>
                          </div>
                        </div>

                        {/* Interactive Scan Simulator Overlay */}
                        <div className="absolute inset-x-0 top-3 px-3">
                          <span className="text-[8px] font-bold text-amber-400 bg-zinc-950/90 border border-zinc-800 px-2.5 py-1 rounded-full uppercase tracking-wider block text-center max-w-[240px] mx-auto font-mono">
                            {scanTarget === 'order' ? 'SCANNING FOR BILLING' : 'SCANNING TO OPEN SHOP'}
                          </span>
                        </div>

                        <div className="absolute top-1/2 left-0 right-0 -translate-y-1/2 p-3 bg-zinc-950/95 border-y border-zinc-850 flex flex-col gap-1.5 text-center">
                          <span className="text-[8px] font-bold text-zinc-400 uppercase tracking-wider font-mono">Simulate Scan QR Detection</span>
                          <div className="grid grid-cols-2 gap-1 max-h-24 overflow-y-auto pr-0.5">
                            {customers.map(c => (
                              <button
                                key={c.id}
                                onClick={() => handleScannedResult(c.id)}
                                className="p-1 bg-zinc-900 hover:bg-zinc-850 text-[9px] font-bold text-zinc-200 rounded border border-zinc-800 transition truncate cursor-pointer"
                              >
                                {c.shopName} ({c.id})
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Action buttons inside scan panel */}
                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2">
                          <button
                            onClick={stopCameraScan}
                            className="px-3.5 py-1.5 bg-zinc-950/90 hover:bg-zinc-900 rounded-full text-[9px] font-bold text-white tracking-wider border border-zinc-850 backdrop-blur-md transition cursor-pointer"
                          >
                            Cancel Scan
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center p-4">
                        <QrCode className="h-10 w-10 text-amber-400/80 mx-auto mb-2 animate-pulse" />
                        <h4 className="text-xs font-bold text-white tracking-wide uppercase font-mono">Ready to Bill Order</h4>
                        <p className="text-[9px] text-zinc-400 mt-1.5 max-w-[240px] mx-auto leading-normal">
                          Select a tea shop from the simulated dropdown menu or open the live-simulation scanner.
                        </p>

                        <div className="mt-4 flex flex-col gap-2">
                          <button
                            onClick={startCameraScan}
                            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 rounded-xl text-xs font-bold text-white tracking-wide transition shadow-md flex items-center justify-center gap-1.5 cursor-pointer border border-amber-500/10"
                          >
                            <Camera className="h-3.5 w-3.5" />
                            Open QR Scanner
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* QUICK CUSTOMER SELECTOR FOR EASY TESTING */}
                  <div className="bg-zinc-900 rounded-2xl p-3 border border-zinc-800 shadow-sm flex flex-col gap-2">
                    <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider font-mono">
                      Select Customer Shop (Mock QR Scan)
                    </label>
                    <select
                      value={selectedOrderCustomer?.id || ''}
                      onChange={(e) => {
                        const cust = customers.find(c => c.id === e.target.value);
                        if (cust) {
                          setSelectedOrderCustomer(cust);
                          setOrderError(null);
                          triggerToast(`Shop selected: ${cust.shopName}`);
                        } else {
                          setSelectedOrderCustomer(null);
                        }
                      }}
                      className="text-xs bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-white focus:outline-hidden"
                      id="mock_scan_select"
                    >
                      <option value="">-- Click here to select & bill shop --</option>
                      {customers.map(c => (
                        <option key={c.id} value={c.id} className="bg-zinc-900 text-white">
                          {c.shopName} ({c.id}) - Bal: ₹{c.walletBalance}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* ORDER FORM WRAPPER */}
                  {selectedOrderCustomer && (
                    <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-4 space-y-4 shadow-md animate-fade-in" id="order_form">
                      {/* Customer Header Info */}
                      <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                        <div>
                          <span className="text-[8px] bg-amber-500/10 text-amber-400 font-bold px-1.5 py-0.5 rounded uppercase tracking-wide font-mono border border-amber-500/10">BILLING TO</span>
                          <h4 className="text-xs font-bold text-white mt-1.5">{selectedOrderCustomer.shopName} ({selectedOrderCustomer.id})</h4>
                        </div>
                        <div className="text-right">
                          <span className="text-[8px] text-zinc-500 font-bold block uppercase font-mono">Wallet Balance</span>
                          <span className={`text-xs font-bold font-mono ${selectedOrderCustomer.walletBalance < 50 ? 'text-red-400' : 'text-emerald-400'}`}>
                            ₹{selectedOrderCustomer.walletBalance}
                          </span>
                        </div>
                      </div>

                      {/* Cash + Wallet dual payment modes */}
                      <div className="space-y-1.5 text-left bg-zinc-950/30 p-2.5 rounded-xl border border-zinc-850">
                        <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider block font-mono">💵 Select Payment Mode</span>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentMode('WALLET');
                              setOrderError(null);
                            }}
                            className={`py-1.5 px-2.5 rounded-lg text-[10px] font-bold font-mono transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                              paymentMode === 'WALLET'
                                ? 'bg-amber-600 border-amber-500 text-white shadow-sm'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            <Wallet className="h-3.5 w-3.5" />
                            Wallet Debit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentMode('CASH');
                              setOrderError(null);
                            }}
                            className={`py-1.5 px-2.5 rounded-lg text-[10px] font-bold font-mono transition-all border flex items-center justify-center gap-1.5 cursor-pointer ${
                              paymentMode === 'CASH'
                                ? 'bg-zinc-100 border-white text-zinc-950 shadow-sm'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            <Banknote className="h-3.5 w-3.5" />
                            Cash Order
                          </button>
                        </div>
                      </div>

                      {/* Tea Menu Incrementer List */}
                      <div className="space-y-2">
                        <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider block font-mono">Select Items & Quantities</span>
                        
                        {DEFAULT_TEA_MENU.map((tea) => {
                          const quantity = orderCart[tea.id] || 0;
                          return (
                            <div key={tea.id} className="flex items-center justify-between p-2.5 bg-zinc-950/40 hover:bg-zinc-950/80 rounded-xl border border-zinc-800/60 transition">
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400 shrink-0 border border-amber-500/10">
                                  {tea.id === 'tea_reg' ? <Coffee className="h-4 w-4" /> : tea.id === 'tea_adrak' ? <Sparkles className="h-4 w-4" /> : tea.id === 'tea_elaichi' ? <Leaf className="h-4 w-4" /> : <Flame className="h-4 w-4" />}
                                </div>
                                <div className="text-left">
                                  <h4 className="text-xs font-bold text-zinc-200 leading-tight">{tea.name}</h4>
                                  <span className="text-[9px] font-bold text-zinc-500 font-mono">₹{tea.price} / cup</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <button
                                  onClick={() => handleQuantityChange(tea.id, -1)}
                                  className="w-6 h-6 rounded-md bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-650 text-white font-bold flex items-center justify-center text-xs transition border border-zinc-700/50 cursor-pointer"
                                >
                                  -
                                </button>
                                <span className="text-xs font-bold text-white w-4 text-center font-mono">{quantity}</span>
                                <button
                                  onClick={() => handleQuantityChange(tea.id, 1)}
                                  className="w-6 h-6 rounded-md bg-zinc-800 hover:bg-zinc-700 active:bg-zinc-650 text-white font-bold flex items-center justify-center text-xs transition border border-zinc-700/50 cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Error messaging inside invoice panel */}
                      {orderError && (
                        <div className="bg-red-950/40 text-red-400 text-[10px] p-2.5 rounded-xl border border-red-500/20 font-bold leading-normal font-mono">
                          {orderError}
                        </div>
                      )}

                      {/* Invoice Summary Box */}
                      {getCartTotal() > 0 && (
                        <div className="bg-zinc-950/60 rounded-xl p-3 border border-zinc-800 space-y-1.5 font-mono">
                          <div className="flex items-center justify-between text-[10px] text-zinc-400">
                            <span>Total Cups Ordered</span>
                            <span className="font-bold text-white">{getCartCupsCount()} cups</span>
                          </div>
                          <div className="flex items-center justify-between text-xs text-white font-bold border-t border-dashed border-zinc-800 pt-2">
                            <span>Total Order Amount</span>
                            <span className="text-sm text-amber-400 font-bold">₹{getCartTotal()}</span>
                          </div>
                        </div>
                      )}

                      {/* Confirm Billing Button */}
                      <button
                        onClick={handlePlaceOrder}
                        disabled={getCartTotal() <= 0}
                        className={`w-full py-2.5 rounded-xl text-xs font-bold tracking-wide transition shadow-md border ${
                          getCartTotal() > 0
                            ? 'bg-amber-600 hover:bg-amber-700 text-white border-amber-500/10 cursor-pointer'
                            : 'bg-zinc-800 text-zinc-500 border-zinc-700/20 cursor-not-allowed'
                        }`}
                        id="place_order_btn"
                      >
                        {paymentMode === 'CASH' ? 'Confirm Cash Order' : 'Confirm Order & Deduct Wallet'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* ========================================================= */}
              {/* TAB 4: ADVANCED LEDGER, REPORTS & BACKUP HUB */}
              {/* ========================================================= */}
              {activeTab === 'ledger' && (
                <div className="space-y-3 animate-fade-in" id="ledger_tab">
                  {/* Tab Sub-Segment Controls */}
                  <div className="bg-zinc-950 p-1 rounded-xl border border-zinc-850 flex items-center justify-between">
                    <button
                      onClick={() => setLedgerViewTab('LEDGER')}
                      className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold font-mono transition-all ${
                        ledgerViewTab === 'LEDGER'
                          ? 'bg-amber-600 text-white shadow-sm'
                          : 'text-zinc-500 hover:text-zinc-350'
                      }`}
                    >
                      📜 Ledger
                    </button>
                    <button
                      onClick={() => setLedgerViewTab('REPORTS')}
                      className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold font-mono transition-all ${
                        ledgerViewTab === 'REPORTS'
                          ? 'bg-amber-600 text-white shadow-sm'
                          : 'text-zinc-500 hover:text-zinc-350'
                      }`}
                    >
                      📈 Reports
                    </button>
                    <button
                      onClick={() => setLedgerViewTab('BACKUP')}
                      className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold font-mono transition-all ${
                        ledgerViewTab === 'BACKUP'
                          ? 'bg-amber-600 text-white shadow-sm'
                          : 'text-zinc-500 hover:text-zinc-350'
                      }`}
                    >
                      🗄️ Admin
                    </button>
                  </div>

                  {/* SUB-VIEW 1: LEDGER VIEW (CHRONOLOGICAL) */}
                  {ledgerViewTab === 'LEDGER' && (
                    <div className="space-y-3">
                      {/* Search and Excel Export */}
                      <div className="flex items-center justify-between bg-zinc-900/60 p-2 rounded-xl border border-zinc-850 gap-2">
                        <span className="text-[10px] font-bold text-zinc-400 font-mono">
                          Total: {transactions.length} Transactions
                        </span>
                        <button
                          onClick={() => {
                            const headers = ['TXN ID', 'Merchant ID', 'Shop Name', 'Type', 'Amount (INR)', 'Timestamp', 'Details'];
                            const data = transactions.map(t => ({
                              'TXN ID': t.id,
                              'Merchant ID': t.customerId,
                              'Shop Name': t.shopName,
                              'Type': t.type,
                              'Amount (INR)': t.amount,
                              'Timestamp': new Date(t.timestamp).toLocaleString(),
                              'Details': t.details
                            }));
                            exportToExcel(data, `teadrop_ledger_${Date.now()}.csv`, headers);
                          }}
                          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-zinc-950 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 hover:text-white rounded-lg text-[9px] font-bold transition font-mono cursor-pointer"
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" />
                          Excel Export
                        </button>
                      </div>

                      {/* Transaction entries scroll list */}
                      <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
                        {transactions.length === 0 ? (
                          <div className="text-center py-10 bg-zinc-900 rounded-2xl border border-zinc-800">
                            <History className="h-8 w-8 text-zinc-600 mx-auto mb-2" />
                            <p className="text-[10px] text-zinc-500 font-medium font-mono">No transactions recorded yet.</p>
                          </div>
                        ) : (
                          [...transactions]
                            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                            .map(txn => {
                              const isRecharge = txn.type === 'RECHARGE';
                              return (
                                <div
                                  key={txn.id}
                                  onClick={() => {
                                    if (txn.type === 'ORDER') {
                                      setSelectedReceiptTxn(txn);
                                    }
                                  }}
                                  className={`p-2.5 bg-zinc-900 rounded-xl border border-zinc-800/80 shadow-3xs flex items-center justify-between text-left transition-all ${
                                    txn.type === 'ORDER' ? 'cursor-pointer hover:bg-zinc-850' : ''
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0 flex-1">
                                    <div className={`w-7.5 h-7.5 rounded-full flex items-center justify-center shrink-0 border ${
                                      isRecharge ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/10' : 'bg-amber-500/10 text-amber-400 border-amber-500/10'
                                    }`}>
                                      {isRecharge ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-[10px] font-bold text-white truncate font-sans">{txn.shopName}</span>
                                        <span className={`text-[7px] px-1 rounded-sm uppercase tracking-wider font-bold font-mono border ${isRecharge ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/10' : 'bg-amber-500/15 text-amber-400 border-amber-500/10'}`}>
                                          {txn.type}
                                        </span>
                                      </div>
                                      <p className="text-[8.5px] text-zinc-400 truncate max-w-full font-sans mt-0.5">{txn.details}</p>
                                      <span className="text-[7.5px] text-zinc-500 block flex items-center gap-1 font-mono mt-0.5">
                                        <Clock className="h-2 w-2 text-zinc-600" />
                                        {new Date(txn.timestamp).toLocaleDateString([], {day: '2-digit', month: 'short'})} • {new Date(txn.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="text-right pl-2 shrink-0 font-mono">
                                    <span className={`text-[11px] font-bold ${isRecharge ? 'text-emerald-400' : 'text-zinc-300'}`}>
                                      {isRecharge ? '+' : '-'}₹{txn.amount}
                                    </span>
                                  </div>
                                </div>
                              );
                            })
                        )}
                      </div>
                    </div>
                  )}

                  {/* SUB-VIEW 2: ANALYTICS & REPORTS (DAILY, WEEKLY, MONTHLY) */}
                  {ledgerViewTab === 'REPORTS' && (() => {
                    const data = getAnalyticsData(reportPeriod);
                    const maxVal = Math.max(...data.dataPoints, 100);
                    return (
                      <div className="space-y-3 animate-fade-in text-left">
                        {/* Period Select Button Group */}
                        <div className="bg-zinc-900/60 p-1 rounded-xl border border-zinc-850 flex items-center justify-between">
                          {(['DAILY', 'WEEKLY', 'MONTHLY'] as const).map(p => (
                            <button
                              key={p}
                              onClick={() => setReportPeriod(p)}
                              className={`flex-1 py-1 rounded-lg text-[8.5px] font-bold font-mono transition-all cursor-pointer ${
                                reportPeriod === p
                                  ? 'bg-zinc-850 text-amber-400 border border-zinc-700/50 shadow-sm'
                                  : 'text-zinc-500 hover:text-zinc-350'
                              }`}
                            >
                              {p}
                            </button>
                          ))}
                        </div>

                        {/* Chart card containing responsive pure SVG layout */}
                        <div className="bg-zinc-900 p-3.5 rounded-2xl border border-zinc-800 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider font-mono">
                              📈 {reportPeriod === 'DAILY' ? 'Revenue (Last 7 Days)' : reportPeriod === 'WEEKLY' ? 'Revenue (Last 4 Weeks)' : 'Revenue (Last 6 Months)'}
                            </span>
                            <span className="text-[10px] font-bold text-amber-400 font-mono">Total: ₹{data.totalRevenue}</span>
                          </div>

                          {/* Beautiful pure SVG Chart */}
                          <div className="h-22 bg-zinc-950/40 rounded-xl p-2 border border-zinc-850 flex items-center justify-center relative">
                            <svg className="w-full h-full overflow-visible" viewBox="0 0 240 60">
                              {/* Horizontal Guideline grids */}
                              <line x1="15" y1="10" x2="225" y2="10" stroke="#1f1f22" strokeWidth="0.5" strokeDasharray="1.5" />
                              <line x1="15" y1="30" x2="225" y2="30" stroke="#1f1f22" strokeWidth="0.5" strokeDasharray="1.5" />
                              <line x1="15" y1="50" x2="225" y2="50" stroke="#2d2d30" strokeWidth="0.75" />

                              {/* Bars rendering with dynamic bounds */}
                              {data.dataPoints.map((val, i) => {
                                const count = data.labels.length;
                                const colWidth = reportPeriod === 'DAILY' ? 12 : 18;
                                const spacing = (210 / (count - 1 || 1));
                                const x = 15 + i * spacing - colWidth / 2;
                                const height = (val / maxVal) * 40;
                                const y = 50 - height;

                                return (
                                  <g key={i}>
                                    {/* Column rect */}
                                    <rect
                                      x={x}
                                      y={y}
                                      width={colWidth}
                                      height={Math.max(1, height)}
                                      rx={1.5}
                                      fill="url(#goldGradient)"
                                      className="transition-all duration-300 hover:opacity-80"
                                    />
                                    {/* Hover amount text */}
                                    {val > 0 && (
                                      <text
                                        x={x + colWidth / 2}
                                        y={Math.max(8, y - 2)}
                                        textAnchor="middle"
                                        fill="#f59e0b"
                                        fontSize="5"
                                        fontWeight="bold"
                                        className="font-mono"
                                      >
                                        ₹{val}
                                      </text>
                                    )}
                                    {/* X labels */}
                                    <text
                                      x={x + colWidth / 2}
                                      y="57"
                                      textAnchor="middle"
                                      fill="#71717a"
                                      fontSize="5"
                                      fontWeight="medium"
                                      className="font-mono"
                                    >
                                      {data.labels[i]}
                                    </text>
                                  </g>
                                );
                              })}

                              {/* Defs for amber gradients */}
                              <defs>
                                <linearGradient id="goldGradient" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.9" />
                                  <stop offset="100%" stopColor="#78350f" stopOpacity="0.4" />
                                </linearGradient>
                              </defs>
                            </svg>
                          </div>
                        </div>

                        {/* Key Metrics Bento */}
                        <div className="grid grid-cols-2 gap-2">
                          <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-800">
                            <span className="text-[8px] text-zinc-500 font-bold block uppercase tracking-wider font-mono">Cups Volume</span>
                            <span className="text-sm font-bold text-white font-mono mt-1 block">{data.totalCups} cups</span>
                          </div>
                          <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-800">
                            <span className="text-[8px] text-zinc-500 font-bold block uppercase tracking-wider font-mono">Avg Ticket Size</span>
                            <span className="text-sm font-bold text-amber-500 font-mono mt-1 block">₹{data.avgTicketValue}</span>
                          </div>
                        </div>

                        {/* Tea item breakdown */}
                        <div className="bg-zinc-900 p-3 rounded-xl border border-zinc-800 space-y-2">
                          <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider block font-mono">☕ Tea Sales Breakdown</span>
                          <div className="space-y-1.5">
                            {data.teaBreakdown.map(tea => (
                              <div key={tea.name} className="flex items-center justify-between p-2 bg-zinc-950/40 rounded-lg text-[9px] border border-zinc-850 font-mono">
                                <span className="font-sans font-medium text-zinc-300">{tea.name}</span>
                                <div className="flex items-center gap-4 text-right">
                                  <span className="text-zinc-500">{tea.cups} cups</span>
                                  <span className="font-bold text-amber-400">₹{tea.revenue}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* SUB-VIEW 3: BACKUP, RESTORE & DATA MANAGEMENT */}
                  {ledgerViewTab === 'BACKUP' && (
                    <div className="bg-zinc-900 p-4 rounded-2xl border border-zinc-800 space-y-4 text-left animate-fade-in font-mono">
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                          <Database className="h-4 w-4 text-amber-500" />
                          Database Operations
                        </h4>
                        <p className="text-[9px] text-zinc-500 mt-0.5">Admin-only secure ledger backup and JSON hot-reload.</p>
                      </div>

                      {/* Backup Download */}
                      <div className="p-3 bg-zinc-950/60 rounded-xl border border-zinc-850 space-y-2">
                        <span className="text-[9px] text-zinc-400 font-bold block uppercase tracking-wider">1. Create Local Backup</span>
                        <p className="text-[8px] text-zinc-500 leading-normal">
                          Exports all customers, wallet balances, and the transaction history database into an offline JSON ledger.
                        </p>
                        <button
                          onClick={() => {
                            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ customers, transactions }, null, 2));
                            const downloadAnchor = document.createElement('a');
                            downloadAnchor.setAttribute("href", dataStr);
                            downloadAnchor.setAttribute("download", `teadrop_backup_${new Date().toISOString().split('T')[0]}.json`);
                            document.body.appendChild(downloadAnchor);
                            downloadAnchor.click();
                            downloadAnchor.remove();
                            triggerToast("🗄️ JSON Database backup triggered!");
                          }}
                          className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download JSON Backup
                        </button>
                      </div>

                      {/* Restore Upload */}
                      <div className="p-3 bg-zinc-950/60 rounded-xl border border-zinc-850 space-y-2">
                        <span className="text-[9px] text-zinc-400 font-bold block uppercase tracking-wider">2. Restore Database</span>
                        <p className="text-[8px] text-zinc-500 leading-normal">
                          Import and override the live state with an exported `.json` ledger backup.
                        </p>
                        <label className="w-full py-2 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-300 hover:text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer">
                          <Upload className="h-3.5 w-3.5 text-amber-500" />
                          <span>Select Backup File</span>
                          <input
                            type="file"
                            accept=".json"
                            onChange={(e) => {
                              const fileReader = new FileReader();
                              if (e.target.files && e.target.files[0]) {
                                fileReader.readAsText(e.target.files[0], "UTF-8");
                                fileReader.onload = (event) => {
                                  try {
                                    const parsed = JSON.parse(event.target?.result as string);
                                    if (parsed && Array.isArray(parsed.customers)) {
                                      // Trigger parent import
                                      if (window.confirm(`Are you sure you want to restore? This will overwrite the database with ${parsed.customers.length} shops.`)) {
                                        // Update local states & writeback
                                        localStorage.setItem('teadrop_customers', JSON.stringify(parsed.customers));
                                        if (parsed.transactions) {
                                          localStorage.setItem('teadrop_transactions', JSON.stringify(parsed.transactions));
                                        }
                                        // Force window reload to synchronize all modules smoothly
                                        triggerToast("⚡ Restoring database and rebooting terminal...");
                                        setTimeout(() => {
                                          window.location.reload();
                                        }, 1000);
                                      }
                                    } else {
                                      alert("Invalid file structure. Ensure backup file contains 'customers' list.");
                                    }
                                  } catch (err) {
                                    alert("Could not parse JSON. Ensure it is a valid TeaDrop backup file.");
                                  }
                                };
                              }
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Android Tab Bar */}
            <div className="h-[62px] border-t border-zinc-850 bg-zinc-950 px-3 flex items-center justify-around shrink-0 z-40 pb-1 shadow-2xl">
              <button
                onClick={() => { setActiveTab('dashboard'); setSelectedCustomer(null); }}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 w-16 transition-all cursor-pointer ${
                  activeTab === 'dashboard' ? 'text-amber-400 font-bold' : 'text-zinc-500 hover:text-zinc-350'
                }`}
                id="tab_home_btn"
              >
                <LayoutDashboard className="h-4.5 w-4.5" />
                <span className="text-[9px] font-mono">Dashboard</span>
              </button>

              <button
                onClick={() => { setActiveTab('customers'); setSelectedCustomer(null); }}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 w-16 transition-all cursor-pointer ${
                  activeTab === 'customers' ? 'text-amber-400 font-bold' : 'text-zinc-500 hover:text-zinc-350'
                }`}
                id="tab_customers_btn"
              >
                <Users className="h-4.5 w-4.5" />
                <span className="text-[9px] font-mono">Shops</span>
              </button>

              <button
                onClick={() => { setActiveTab('order'); setSelectedCustomer(null); }}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 w-16 transition-all cursor-pointer ${
                  activeTab === 'order' ? 'text-amber-400 font-bold' : 'text-zinc-500 hover:text-zinc-350'
                }`}
                id="tab_order_btn"
              >
                <QrCode className="h-4.5 w-4.5" />
                <span className="text-[9px] font-mono">Order</span>
              </button>

              <button
                onClick={() => { setActiveTab('ledger'); setSelectedCustomer(null); }}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 w-16 transition-all cursor-pointer ${
                  activeTab === 'ledger' ? 'text-amber-400 font-bold' : 'text-zinc-500 hover:text-zinc-350'
                }`}
                id="tab_ledger_btn"
              >
                <History className="h-4.5 w-4.5" />
                <span className="text-[9px] font-mono">Ledger</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Android System Nav Bar */}
      <div className="h-7 bg-stone-900 shrink-0 flex items-center justify-center gap-16 relative z-50 rounded-b-[36px]">
        <div className="w-4 h-4 border-2 border-stone-700 rounded-xs flex items-center justify-center cursor-pointer active:scale-95">
          <div className="w-1.5 h-1.5 bg-transparent border-t-2 border-l-2 border-stone-700 -rotate-45 ml-0.5"></div>
        </div>
        <div className="w-3.5 h-3.5 border-2 border-stone-700 rounded-full cursor-pointer active:scale-95"></div>
        <div className="w-3.5 h-3.5 bg-transparent border-2 border-stone-700 rounded-xs cursor-pointer active:scale-95"></div>
      </div>

      {/* ========================================================= */}
      {/* MODAL 1: REGISTER NEW CUSTOMER SHOP */}
      {/* ========================================================= */}
      {showRegisterModal && (
        <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-md flex items-center justify-center p-5 z-50">
          <div className="bg-zinc-900 rounded-3xl p-5 w-full max-w-[320px] space-y-4 border border-zinc-800 shadow-2xl animate-scale-up text-left">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Register Tea Shop</h3>
              <button
                onClick={() => setShowRegisterModal(false)}
                className="text-zinc-500 hover:text-zinc-350 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleRegister} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider font-mono">Shop Name</label>
                <div className="relative">
                  <MapPin className="absolute left-2.5 top-2.5 h-4 w-4 text-zinc-500" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Chai Sutta Bar"
                    value={newShopName}
                    onChange={(e) => setNewShopName(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl focus:outline-hidden text-white placeholder-zinc-600"
                    id="new_shop_name"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider font-mono">Owner Full Name</label>
                <div className="relative">
                  <User className="absolute left-2.5 top-2.5 h-4 w-4 text-zinc-500" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Anand Kumar"
                    value={newOwnerName}
                    onChange={(e) => setNewOwnerName(e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl focus:outline-hidden text-white placeholder-zinc-600"
                    id="new_owner_name"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider font-mono">Mobile Number</label>
                <div className="relative">
                  <Phone className="absolute left-2.5 top-2.5 h-4 w-4 text-zinc-500" />
                  <input
                    type="tel"
                    required
                    pattern="[0-9]{10}"
                    maxLength={10}
                    placeholder="e.g. 9876543210"
                    value={newMobile}
                    onChange={(e) => setNewMobile(e.target.value.replace(/\D/g, ''))}
                    className="w-full text-xs pl-8 pr-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl focus:outline-hidden text-white placeholder-zinc-600 font-mono"
                    id="new_mobile_number"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-md transition border border-amber-500/10 cursor-pointer font-mono"
                id="submit_register_btn"
              >
                Generate Account & QR
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 2: WALLET RECHARGE WITH PRESETS */}
      {/* ========================================================= */}
      {showRechargeModal && selectedCustomer && (
        <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-md flex items-center justify-center p-5 z-50">
          <div className="bg-zinc-900 rounded-3xl p-5 w-full max-w-[320px] space-y-4 border border-zinc-800 shadow-2xl animate-scale-up text-left">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Recharge Wallet</h3>
                <p className="text-[10px] text-zinc-400 mt-0.5">{selectedCustomer.shopName}</p>
              </div>
              <button
                onClick={() => {
                  setShowRechargeModal(false);
                  setRechargeAmount('');
                  setCustomRechargeAmount('');
                  setUpiTxnId('');
                }}
                className="text-zinc-500 hover:text-zinc-350 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Payment Method Selector */}
              <div className="space-y-1.5">
                <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider block font-mono">Select Payment Method</span>
                <div className="grid grid-cols-2 gap-2 font-mono">
                  <button
                    onClick={() => setRechargeMethod('UPI')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer border ${
                      rechargeMethod === 'UPI'
                        ? 'bg-amber-600/10 border-amber-500/55 text-amber-400 shadow-inner'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-300'
                    }`}
                  >
                    <Banknote className="h-3.5 w-3.5" />
                    <span>UPI Pay</span>
                  </button>
                  <button
                    onClick={() => setRechargeMethod('CASH')}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer border ${
                      rechargeMethod === 'CASH'
                        ? 'bg-amber-600/10 border-amber-500/55 text-amber-400 shadow-inner'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-300'
                    }`}
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    <span>Cash Entry</span>
                  </button>
                </div>
              </div>

              {/* UPI Transaction ID Input */}
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider block font-mono">UPI Transaction ID</span>
                <input
                  type="text"
                  placeholder="e.g. UPI98234710928"
                  value={upiTxnId}
                  onChange={(e) => setUpiTxnId(e.target.value)}
                  className="w-full text-xs px-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl focus:outline-hidden text-white placeholder-zinc-600 font-mono"
                  id="recharge_upi_id_input"
                />
              </div>

              {/* Presets */}
              <div className="space-y-1.5">
                <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider block font-mono">Select Preset Amount</span>
                <div className="grid grid-cols-3 gap-2 font-mono">
                  {[500, 1000, 2000].map(amt => (
                    <button
                      key={amt}
                      onClick={() => executeRecharge(amt)}
                      className="py-2.5 bg-zinc-950 hover:bg-amber-600 hover:text-white border border-zinc-800 text-zinc-300 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer"
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Input */}
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider block font-mono">Or Enter Custom Amount</span>
                <div className="flex gap-2 font-mono">
                  <div className="relative flex-1">
                    <span className="absolute left-3.5 top-2.5 text-xs font-bold text-zinc-500">₹</span>
                    <input
                      type="number"
                      placeholder="e.g. 750"
                      value={customRechargeAmount}
                      onChange={(e) => setCustomRechargeAmount(e.target.value)}
                      className="w-full text-xs pl-7 pr-3 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl focus:outline-hidden text-white placeholder-zinc-600 font-bold"
                      id="custom_recharge_input"
                    />
                  </div>
                  <button
                    onClick={() => executeRecharge(parseFloat(customRechargeAmount) || 0)}
                    disabled={!customRechargeAmount || parseFloat(customRechargeAmount) <= 0}
                    className="px-4 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer border border-amber-500/10"
                    id="submit_custom_recharge_btn"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: INVOICE / RECEIPT DISPLAY */}
      {/* ========================================================= */}
      {selectedReceiptTxn && (
        <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-md flex items-center justify-center p-5 z-50">
          <div className="bg-zinc-900 rounded-3xl p-5 w-full max-w-[320px] space-y-4 border border-zinc-800 shadow-2xl animate-scale-up text-left relative overflow-hidden font-sans">
            
            {/* Traditional Receipt Jagged Edge Accent */}
            <div className="absolute top-0 inset-x-0 h-1 bg-amber-500"></div>

            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <div>
                <h4 className="text-[10px] font-bold text-amber-400 tracking-wider uppercase font-mono">Order Invoice</h4>
                <p className="text-[8px] text-zinc-500 font-mono mt-0.5">{selectedReceiptTxn.id}</p>
              </div>
              <button
                onClick={() => setSelectedReceiptTxn(null)}
                className="text-zinc-500 hover:text-zinc-350 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Merchant info */}
            <div className="text-center py-2.5 border-b border-dashed border-zinc-800">
              <h3 className="text-xs font-black text-white uppercase tracking-widest font-mono">TeaDrop Supply Co.</h3>
              <p className="text-[9px] text-zinc-400 mt-0.5">High Quality Hill-grown tea leaves</p>
              <p className="text-[8px] text-zinc-500 font-mono mt-1">
                {new Date(selectedReceiptTxn.timestamp).toLocaleString()}
              </p>
            </div>

            {/* Customer Details */}
            <div className="text-[10px] space-y-0.5 text-zinc-400">
              <div className="flex justify-between">
                <span>Shop:</span>
                <span className="font-bold text-white">{selectedReceiptTxn.shopName}</span>
              </div>
              <div className="flex justify-between">
                <span>ID:</span>
                <span className="font-mono text-zinc-300 font-bold">{selectedReceiptTxn.customerId}</span>
              </div>
            </div>

            {/* Ordered Items Table */}
            <div className="border-t border-b border-zinc-800 py-2 space-y-1">
              <div className="flex justify-between text-[8px] font-bold text-zinc-500 uppercase tracking-wider pb-1 font-mono">
                <span>Description</span>
                <span>Qty x Rate</span>
                <span>Total</span>
              </div>

              {selectedReceiptTxn.items?.map((item, idx) => (
                <div key={idx} className="flex justify-between text-[10px] text-zinc-300">
                  <span className="font-medium">{item.teaName}</span>
                  <span className="font-mono text-zinc-500">{item.quantity} x ₹{item.price}</span>
                  <span className="font-bold font-mono text-white">₹{item.quantity * item.price}</span>
                </div>
              ))}
            </div>

            {/* Cash total */}
            <div className="flex items-center justify-between font-bold text-white font-mono">
              <span className="text-xs uppercase tracking-wider">Amount Deducted</span>
              <span className="text-sm text-amber-400 font-bold">₹{selectedReceiptTxn.amount}</span>
            </div>

            {/* Footer with printer simulation */}
            <div className="pt-2 text-center text-[8px] text-zinc-500 leading-normal border-t border-dashed border-zinc-800">
              <p>Wallet balance updated automatically.</p>
              <p className="font-semibold text-zinc-400 mt-1">Thank you for your valuable business!</p>
              
              <div className="mt-3 flex justify-center gap-2">
                <button
                  onClick={() => {
                    setShowBluetoothPrintHub(true);
                  }}
                  className="px-3.5 py-1.5 bg-amber-500/10 hover:bg-amber-500/25 border border-amber-500/20 rounded-lg text-[8px] font-bold text-amber-400 transition flex items-center gap-1.5 mx-auto cursor-pointer font-mono"
                >
                  <Printer className="h-3 w-3" />
                  Thermal Print (Bluetooth)
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: ADMIN PIN CHANGE */}
      {/* ========================================================= */}
      {showPinChangeModal && (
        <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-md flex items-center justify-center p-5 z-50">
          <div className="bg-zinc-900 rounded-3xl p-5 w-full max-w-[320px] space-y-4 border border-zinc-800 shadow-2xl animate-scale-up text-left">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Change Admin PIN</h3>
                <p className="text-[9px] text-zinc-400 mt-0.5">Secure your transaction terminal</p>
              </div>
              <button
                onClick={() => {
                  setShowPinChangeModal(false);
                  setCurrentPinInput('');
                  setNewPinInput('');
                  setConfirmNewPinInput('');
                  setPinChangeError('');
                }}
                className="text-zinc-500 hover:text-zinc-350 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider font-mono">Current PIN</label>
                <input
                  type="password"
                  maxLength={4}
                  placeholder="••••"
                  value={currentPinInput}
                  onChange={(e) => {
                    setCurrentPinInput(e.target.value.replace(/\D/g, ''));
                    setPinChangeError('');
                  }}
                  className="w-full text-center tracking-widest text-xs py-2 bg-zinc-950 border border-zinc-800 rounded-xl focus:outline-hidden text-white font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider font-mono">New 4-Digit PIN</label>
                <input
                  type="password"
                  maxLength={4}
                  placeholder="••••"
                  value={newPinInput}
                  onChange={(e) => {
                    setNewPinInput(e.target.value.replace(/\D/g, ''));
                    setPinChangeError('');
                  }}
                  className="w-full text-center tracking-widest text-xs py-2 bg-zinc-950 border border-zinc-800 rounded-xl focus:outline-hidden text-white font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider font-mono">Confirm New PIN</label>
                <input
                  type="password"
                  maxLength={4}
                  placeholder="••••"
                  value={confirmNewPinInput}
                  onChange={(e) => {
                    setConfirmNewPinInput(e.target.value.replace(/\D/g, ''));
                    setPinChangeError('');
                  }}
                  className="w-full text-center tracking-widest text-xs py-2 bg-zinc-950 border border-zinc-800 rounded-xl focus:outline-hidden text-white font-bold"
                />
              </div>

              {pinChangeError && (
                <p className="text-red-400 text-[9px] font-bold leading-normal font-mono">
                  ⚠️ {pinChangeError}
                </p>
              )}

              <button
                onClick={() => {
                  if (currentPinInput !== adminPin) {
                    setPinChangeError('Current Admin PIN is incorrect!');
                    return;
                  }
                  if (newPinInput.length !== 4) {
                    setPinChangeError('New PIN must be exactly 4 digits!');
                    return;
                  }
                  if (newPinInput !== confirmNewPinInput) {
                    setPinChangeError('New PIN and Confirmation PIN do not match!');
                    return;
                  }
                  setAdminPin(newPinInput);
                  localStorage.setItem('teadrop_admin_pin', newPinInput);
                  setShowPinChangeModal(false);
                  setCurrentPinInput('');
                  setNewPinInput('');
                  setConfirmNewPinInput('');
                  setPinChangeError('');
                  triggerToast('🔒 Admin PIN successfully changed!');
                }}
                className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-md border border-amber-500/10 cursor-pointer font-mono"
              >
                Update Admin PIN
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 5: BLUETOOTH THERMAL PRINT HUB */}
      {/* ========================================================= */}
      {showBluetoothPrintHub && selectedReceiptTxn && (
        <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-md flex items-center justify-center p-5 z-50">
          <div className="bg-zinc-900 rounded-3xl p-5 w-full max-w-[320px] space-y-4 border border-zinc-800 shadow-2xl animate-scale-up text-left relative overflow-hidden font-sans">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Printer className="h-4 w-4 text-amber-400" />
                  Thermal Print Setup
                </h3>
                <p className="text-[9px] text-zinc-400 mt-0.5">ESC/POS Thermal Printer Protocol</p>
              </div>
              <button
                onClick={() => {
                  setShowBluetoothPrintHub(false);
                  setPrintStatus('idle');
                  setPrintProgress(0);
                }}
                className="text-zinc-500 hover:text-zinc-350 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="space-y-3.5">
              {/* Select Bluetooth printer list */}
              <div className="space-y-1.5 text-left">
                <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider block font-mono">Available Bluetooth Devices</span>
                <div className="space-y-1.5 max-h-24 overflow-y-auto">
                  {pairedPrinters.map(printer => (
                    <button
                      key={printer}
                      onClick={() => {
                        setSelectedPrinter(printer);
                        setPrintStatus('connecting');
                        setPrintProgress(0);
                        setTimeout(() => {
                          setPrintStatus('idle');
                          triggerToast(`Connected to ${printer}!`);
                        }, 1000);
                      }}
                      className={`w-full p-2 rounded-xl text-left text-[10px] font-bold border transition flex items-center justify-between cursor-pointer ${
                        selectedPrinter === printer
                          ? 'bg-amber-500/10 border-amber-500/40 text-amber-400'
                          : 'bg-zinc-950 hover:bg-zinc-850 border-zinc-850 text-zinc-400'
                      }`}
                    >
                      <span className="truncate">{printer}</span>
                      <span className="text-[8px] bg-zinc-800 text-zinc-500 px-1 py-0.5 rounded font-mono">
                        {selectedPrinter === printer ? 'Connected' : 'Paired'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Printing Status bar animation */}
              {printStatus !== 'idle' && (
                <div className="p-3 bg-zinc-950/60 rounded-xl border border-zinc-850 text-center space-y-2">
                  <div className="flex items-center justify-between text-[9px] font-mono font-bold text-zinc-400">
                    <span>
                      {printStatus === 'connecting' ? 'Establishing Serial Link...' : printStatus === 'printing' ? 'Sending ESC/POS buffers...' : 'Transmission successful'}
                    </span>
                    <span>{printProgress}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-amber-500 transition-all duration-300"
                      style={{ width: `${printProgress}%` }}
                    ></div>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex gap-2">
                <button
                  disabled={!selectedPrinter || printStatus === 'connecting' || printStatus === 'printing'}
                  onClick={() => {
                    setPrintStatus('printing');
                    setPrintProgress(10);
                    const interval = setInterval(() => {
                      setPrintProgress(p => {
                        if (p >= 100) {
                          clearInterval(interval);
                          setPrintStatus('done');
                          triggerToast('🖨️ Receipt printed successfully on Thermal Printer!');
                          return 100;
                        }
                        return p + 30;
                      });
                    }, 400);
                  }}
                  className="flex-1 py-2 bg-amber-600 hover:bg-amber-700 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold transition shadow-md border border-amber-500/10 font-mono cursor-pointer animate-pulse"
                >
                  {printStatus === 'printing' ? 'Printing...' : 'Print Ticket'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
