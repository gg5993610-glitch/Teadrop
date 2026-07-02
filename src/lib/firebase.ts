import { initializeApp } from 'firebase/app';
import { getFirestore, doc, writeBatch, onSnapshot, DocumentData } from 'firebase/firestore';
import { Customer, Transaction } from '../types';

// Retrieve values from generated firebase config
const firebaseConfig = {
  projectId: "learned-cooler-4ptg6",
  appId: "1:529676496764:web:cd8a190c085c8d79457ef9",
  apiKey: "AIzaSyAQl7kdulz_enPkUQnMZfySaJdweEitgF8",
  authDomain: "learned-cooler-4ptg6.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-teadropwallet-41767ba7-a49a-4843-b747-5f1b59d937da",
  storageBucket: "learned-cooler-4ptg6.firebasestorage.app",
  messagingSenderId: "529676496764"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

/**
 * Synchronize all customers and their computed states to Firebase Firestore in a single atomic batch write.
 */
export async function syncAllCustomersToFirestore(customers: Customer[], transactions: Transaction[]) {
  try {
    const batch = writeBatch(db);
    const todayStr = new Date().toDateString();

    customers.forEach(customer => {
      if (!customer) return;

      const token = customer.walletToken || customer.id;
      if (!token) {
        console.warn("Skipping customer sync: customer id and walletToken are missing", customer);
        return;
      }

      const customerTxns = transactions.filter(t => t.customerId === customer.id);
      
      // Sort newest first
      const sortedTxns = [...customerTxns].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      
      // Find last recharge
      const sortedRecharges = sortedTxns.filter(t => t.type === 'RECHARGE' && t.amount > 0);
      const latestRecharge = sortedRecharges.length > 0 ? sortedRecharges[0] : null;

      // Find last transaction of any type
      const latestTxn = sortedTxns.length > 0 ? sortedTxns[0] : null;

      // Calculate today's orders
      const todayOrders = sortedTxns.filter(t => t.type === 'ORDER' && new Date(t.timestamp).toDateString() === todayStr);
      const todayOrdersAmount = todayOrders.reduce((sum, t) => sum + t.amount, 0);
      const todayCupsCount = todayOrders.reduce((sum, t) => {
        if (t.items) {
          return sum + t.items.reduce((itemSum, item) => itemSum + item.quantity, 0);
        }
        return sum;
      }, 0);

      const docRef = doc(db, 'shops', token);
      batch.set(docRef, {
        id: customer.id || token,
        shopName: customer.shopName || 'Unknown Shop',
        ownerName: customer.ownerName || 'Unknown Owner',
        mobileNumber: customer.mobileNumber || '',
        walletBalance: typeof customer.walletBalance === 'number' ? customer.walletBalance : 0,
        walletToken: token,
        createdAt: customer.createdAt || new Date().toISOString(),
        lastRechargeAmount: latestRecharge ? latestRecharge.amount : null,
        lastRechargeTime: latestRecharge ? latestRecharge.timestamp : null,
        lastTransaction: latestTxn ? {
          type: latestTxn.type,
          amount: latestTxn.amount,
          details: latestTxn.details || '',
          timestamp: latestTxn.timestamp,
          upiTxnId: latestTxn.upiTxnId || null
        } : null,
        last10Transactions: sortedTxns.slice(0, 10).map(t => ({
          id: t.id,
          type: t.type,
          amount: t.amount,
          details: t.details || '',
          timestamp: t.timestamp,
          items: t.items || null,
          upiTxnId: t.upiTxnId || null
        })),
        todayOrdersAmount,
        todayCupsCount,
        lastUpdatedTime: new Date().toISOString()
      }, { merge: true });
    });

    await batch.commit();
    console.log("Synced all customers and derived stats to Firestore.");
  } catch (err) {
    console.error("Error committing sync batch to Firestore:", err);
  }
}

/**
 * Listens to a single customer's real-time changes on the live database.
 */
export function listenToCustomerWallet(walletToken: string, callback: (data: DocumentData | null) => void) {
  if (!walletToken) {
    console.error("listenToCustomerWallet called with empty/undefined walletToken");
    callback(null);
    return () => {};
  }
  const docRef = doc(db, 'shops', walletToken);
  return onSnapshot(docRef, (docSnap) => {
    if (docSnap.exists()) {
      callback(docSnap.data());
    } else {
      callback(null);
    }
  }, (err) => {
    console.error("Error listening to customer snapshot:", err);
    callback(null);
  });
}
