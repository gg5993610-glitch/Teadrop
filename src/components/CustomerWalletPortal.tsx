import React, { useEffect, useState } from 'react';
import { listenToCustomerWallet } from '../lib/firebase';
import { DocumentData } from 'firebase/firestore';
import { Phone, RefreshCw, Coffee, AlertTriangle, ShieldCheck, Clock, ArrowUpRight, ArrowDownLeft, ChevronLeft, ExternalLink } from 'lucide-react';

interface CustomerWalletPortalProps {
  token: string;
  onClose?: () => void; // Optional if navigated from admin
}

export default function CustomerWalletPortal({ token, onClose }: CustomerWalletPortalProps) {
  const [loading, setLoading] = useState<boolean>(true);
  const [shopData, setShopData] = useState<DocumentData | null>(null);
  const [secondsSinceUpdate, setSecondsSinceUpdate] = useState<number>(0);

  // Load and listen to changes from Firestore
  useEffect(() => {
    setLoading(true);
    const unsubscribe = listenToCustomerWallet(token, (data) => {
      setShopData(data);
      setLoading(false);
      setSecondsSinceUpdate(0);
    });

    return () => unsubscribe();
  }, [token]);

  // Live seconds-since-update counter
  useEffect(() => {
    if (!shopData) return;
    const interval = setInterval(() => {
      setSecondsSinceUpdate(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [shopData]);

  const getRelativeTime = (seconds: number) => {
    if (seconds < 5) return 'Just now';
    if (seconds < 60) return `${seconds}s ago`;
    const mins = Math.floor(seconds / 60);
    if (mins === 1) return '1 minute ago';
    return `${mins} minutes ago`;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-6 text-zinc-100 font-sans">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-amber-600 to-amber-800 rounded-2xl flex items-center justify-center shadow-[0_0_30px_rgba(245,158,11,0.2)] border border-amber-500/30 animate-spin">
            <RefreshCw className="h-8 w-8 text-amber-200" />
          </div>
          <h2 className="text-lg font-bold text-amber-400 mt-2">Connecting to Secure Gateway...</h2>
          <p className="text-xs text-zinc-400 max-w-xs">Loading your live read-only TeaDrop merchant wallet ledger.</p>
        </div>
      </div>
    );
  }

  if (!shopData) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-6 text-zinc-100 font-sans">
        <div className="max-w-md w-full bg-zinc-900 rounded-3xl border border-red-500/20 p-8 text-center space-y-6 shadow-xl">
          <div className="w-14 h-14 bg-red-500/10 border border-red-500/20 rounded-full flex items-center justify-center text-red-400 mx-auto">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-red-400">Invalid Wallet URL</h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              This wallet token is incorrect, expired, or does not match any registered merchant in the TeaDrop network.
            </p>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-2xl text-xs font-bold transition flex items-center justify-center gap-2"
            >
              <ChevronLeft className="h-4 w-4" /> Return to Merchant Dashboard
            </button>
          )}
          <a
            href="tel:+919588061961"
            className="block w-full py-3 bg-amber-600/10 hover:bg-amber-600/15 text-amber-400 border border-amber-500/20 rounded-2xl text-xs font-bold transition text-center"
          >
            Helpdesk: +91 95880 61961
          </a>
        </div>
      </div>
    );
  }

  const isLowBalance = shopData.walletBalance < 50;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-amber-500/20 flex flex-col relative overflow-hidden">
      
      {/* Decorative Warm Backlighting Glows */}
      <div className="absolute top-[-20%] left-[-20%] w-[80%] h-[50%] bg-amber-900/15 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[40%] bg-amber-800/10 rounded-full blur-[100px] pointer-events-none"></div>

      {/* Main Container */}
      <div className="flex-1 w-full max-w-md mx-auto px-5 py-6 flex flex-col justify-between z-10">
        
        {/* Top Header Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-amber-600 to-amber-800 rounded-lg flex items-center justify-center border border-amber-500/20 shadow-md">
                <Coffee className="h-4 w-4 text-amber-100" />
              </div>
              <div>
                <span className="text-[10px] text-amber-500 font-mono font-bold tracking-wider uppercase">TeaDrop Wallet</span>
                <span className="block text-[8px] text-zinc-500 font-semibold uppercase leading-tight">Live Portal</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Back to admin button ONLY if navigated from the simulator */}
              {onClose && (
                <button
                  onClick={onClose}
                  className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-400 hover:text-zinc-200 rounded-xl text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="h-3 w-3" />
                  Close
                </button>
              )}

              {/* Secure Token badge */}
              <span className="flex items-center gap-1 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-mono font-bold rounded-full">
                <ShieldCheck className="h-3.5 w-3.5" />
                SECURE
              </span>
            </div>
          </div>

          {/* Shop Card */}
          <div className="bg-zinc-900/80 backdrop-blur-md rounded-3xl border border-zinc-800/80 p-5 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-bl-full pointer-events-none"></div>
            
            <div className="text-left space-y-1">
              <span className="text-[9px] text-amber-400/80 font-bold uppercase tracking-wider font-mono bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/10 inline-block mb-1">
                {shopData.id}
              </span>
              <h1 className="text-xl font-bold tracking-tight text-white leading-tight">{shopData.shopName}</h1>
              <p className="text-xs text-zinc-400 font-medium">Owner: {shopData.ownerName}</p>
            </div>

            <div className="mt-4 pt-3.5 border-t border-zinc-800/50 flex items-center justify-between text-xs text-zinc-400">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                <span className="font-medium text-[10px] text-zinc-500 font-mono">Live Sync Connected</span>
              </div>
              <span className="text-[10px] text-zinc-500 font-mono">Mobile Friendly</span>
            </div>
          </div>

          {/* BALANCE DISPLAY CARD */}
          <div className="bg-zinc-900/80 backdrop-blur-md rounded-3xl border border-zinc-800/80 p-6 shadow-xl flex flex-col items-center text-center relative overflow-hidden">
            {/* Background pattern */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.04)_0%,transparent_70%)] pointer-events-none"></div>
            
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest font-mono">Available Balance</span>
            
            <div className="mt-3.5 relative flex items-baseline justify-center">
              <span className="text-2xl font-bold text-amber-400 mr-1.5 font-mono">₹</span>
              <span className="text-5xl font-black text-white font-mono tracking-tight">{shopData.walletBalance}</span>
            </div>

            {/* Status Warning Badge */}
            {isLowBalance ? (
              <div className="mt-4 flex items-center gap-1.5 px-3 py-1 bg-red-500/10 border border-red-500/20 text-red-400 rounded-full text-[10px] font-bold animate-pulse">
                <AlertTriangle className="h-3.5 w-3.5" />
                CRITICAL LOW BALANCE (Below ₹50)
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-1 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full text-[10px] font-bold">
                ● WALLET ACTIVE
              </div>
            )}

            {/* Live updated clock status */}
            <div className="mt-5 text-[10px] text-zinc-500 font-mono flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-zinc-500" />
              <span>Synced {getRelativeTime(secondsSinceUpdate)} ({formatDate(shopData.lastUpdatedTime)})</span>
            </div>
          </div>

          {/* METRIC Bento Grid */}
          <div className="grid grid-cols-2 gap-3.5">
            {/* Today's Orders */}
            <div className="bg-zinc-900/60 backdrop-blur-md rounded-2xl border border-zinc-800/80 p-4 text-left shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider font-mono">Today's Orders</span>
                <p className="text-lg font-black text-zinc-100 mt-1.5 font-mono">{shopData.todayCupsCount || 0} <span className="text-[10px] font-normal text-zinc-400">cups</span></p>
              </div>
              <div className="border-t border-zinc-800/50 mt-3 pt-2">
                <span className="text-[9px] text-zinc-500 font-semibold block font-mono">Today's Cost</span>
                <span className="text-xs font-bold text-amber-500 font-mono">₹{shopData.todayOrdersAmount || 0}</span>
              </div>
            </div>

            {/* Last Recharge */}
            <div className="bg-zinc-900/60 backdrop-blur-md rounded-2xl border border-zinc-800/80 p-4 text-left shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider font-mono">Last Recharge</span>
                <p className="text-lg font-black text-emerald-400 mt-1.5 font-mono">
                  {shopData.lastRechargeAmount ? `+₹${shopData.lastRechargeAmount}` : 'N/A'}
                </p>
              </div>
              <div className="border-t border-zinc-800/50 mt-3 pt-2">
                <span className="text-[9px] text-zinc-500 font-semibold block font-mono">Recharged On</span>
                <span className="text-[10px] font-bold text-zinc-300 font-mono truncate block max-w-full" title={formatDate(shopData.lastRechargeTime)}>
                  {shopData.lastRechargeTime ? new Date(shopData.lastRechargeTime).toLocaleDateString('en-IN') : 'No records'}
                </span>
              </div>
            </div>
          </div>

          {/* Last 10 Transactions Ledger Card */}
          <div className="bg-zinc-900/60 backdrop-blur-md rounded-3xl border border-zinc-800/80 p-5 text-left shadow-sm">
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider font-mono block mb-3.5">
              📊 Live Statement (Last 10 Transactions)
            </span>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {shopData.last10Transactions && shopData.last10Transactions.length > 0 ? (
                shopData.last10Transactions.map((txn: any, idx: number) => {
                  const isRecharge = txn.type === 'RECHARGE';
                  return (
                    <div key={txn.id || idx} className="p-3 bg-zinc-950/60 rounded-xl border border-zinc-850 flex items-center justify-between text-xs font-mono">
                      <div className="space-y-1 min-w-0 flex-1 pr-3">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                            isRecharge 
                              ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' 
                              : 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                          }`}>
                            {txn.type}
                          </span>
                          <span className="text-[9px] text-zinc-500 font-mono">
                            {txn.timestamp ? new Date(txn.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}
                          </span>
                          <span className="text-[8px] text-zinc-600 font-mono">
                            {txn.timestamp ? new Date(txn.timestamp).toLocaleDateString([], {day: '2-digit', month: 'short'}) : ''}
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-300 truncate max-w-full font-sans font-medium" title={txn.details}>
                          {txn.details}
                        </p>
                      </div>

                      <span className={`text-sm font-bold shrink-0 font-mono ${
                        isRecharge ? 'text-emerald-400' : 'text-zinc-300'
                      }`}>
                        {isRecharge ? '+' : '-'}₹{txn.amount}
                      </span>
                    </div>
                  );
                })
              ) : shopData.lastTransaction ? (
                // Fallback for older synchronized docs
                <div className="p-3 bg-zinc-950/60 rounded-xl border border-zinc-850 flex items-center justify-between text-xs font-mono">
                  <div className="space-y-1 min-w-0 flex-1 pr-3">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                        shopData.lastTransaction.type === 'RECHARGE' 
                          ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' 
                          : 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                      }`}>
                        {shopData.lastTransaction.type}
                      </span>
                      <span className="text-[9px] text-zinc-500 font-mono">
                        {new Date(shopData.lastTransaction.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                    </div>
                    <p className="text-[10px] text-zinc-300 truncate max-w-full font-sans font-medium">
                      {shopData.lastTransaction.details}
                    </p>
                  </div>

                  <span className={`text-sm font-bold shrink-0 font-mono ${
                    shopData.lastTransaction.type === 'RECHARGE' ? 'text-emerald-400' : 'text-amber-400'
                  }`}>
                    {shopData.lastTransaction.type === 'RECHARGE' ? '+' : '-'}₹{shopData.lastTransaction.amount}
                  </span>
                </div>
              ) : (
                <p className="text-[10px] text-zinc-500 italic text-center py-4 font-mono">No transaction history recorded yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* BOTTOM FIXED ZONE: READ ONLY ADVISORY + "CALL TEADROP" CTA */}
        <div className="space-y-4 pt-6 mt-6 border-t border-zinc-900/60">
          {/* Read Only Advisory */}
          <div className="p-3.5 bg-amber-950/15 border border-amber-500/10 rounded-2xl flex items-start gap-2.5">
            <ShieldCheck className="h-4.5 w-4.5 text-amber-500/80 shrink-0 mt-0.5" />
            <p className="text-[10px] text-amber-300/80 leading-relaxed font-sans text-left">
              <strong>Merchant Audit-Only View</strong>: This page is authenticated, read-only, and secured cryptographically. If you require balance adjustments or account modifications, please contact TeaDrop admin.
            </p>
          </div>

          {/* Call TeaDrop Button */}
          <a
            href="tel:+919588061961"
            className="w-full py-3.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-650 hover:to-amber-750 text-white font-bold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 border border-amber-500/20 active:scale-[0.99]"
            id="call_teadrop_btn"
          >
            <Phone className="h-4 w-4" />
            <span>Call TeaDrop Support (+91 95880 61961)</span>
          </a>

          {/* Subtext info */}
          <p className="text-[9px] text-zinc-600 font-mono text-center">
            Secured & Powered by TeaDrop Wallet Cloud © 2026. All rights reserved.
          </p>
        </div>

      </div>
    </div>
  );
}
