import React, { useState } from 'react';
import { BookOpen, UserPlus, ArrowDownLeft, ArrowUpRight, Clock, Phone, AlertCircle, CheckCircle, Search } from 'lucide-react';

export default function KhataLedger({
  customers,
  onAddCustomer,
  onRecordTransaction,
  onRefresh
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [showTxnModal, setShowTxnModal] = useState(false);
  const [txnType, setTxnType] = useState('payment'); // 'payment' or 'credit'
  const [txnAmount, setTxnAmount] = useState('');
  const [txnNote, setTxnNote] = useState('');

  // Add Customer Form State
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustBalance, setNewCustBalance] = useState('0');
  const [newCustNotes, setNewCustNotes] = useState('');

  const totalUdhaar = customers.reduce((sum, c) => sum + (c.balance > 0 ? c.balance : 0), 0);
  const totalDebtors = customers.filter(c => c.balance > 0).length;

  const filteredCustomers = customers.filter(c => 
    c.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.phone && c.phone.includes(searchTerm))
  );

  const handleOpenTxn = (customer, type) => {
    setSelectedCustomer(customer);
    setTxnType(type);
    setTxnAmount('');
    setTxnNote(type === 'payment' ? 'नकद जमा (Cash payment received)' : 'उधार राशन (Credit goods)');
    setShowTxnModal(true);
  };

  const submitTxn = (e) => {
    e.preventDefault();
    const amount = parseFloat(txnAmount);
    if (!selectedCustomer || !amount || amount <= 0) return;
    onRecordTransaction(selectedCustomer.id, txnType, amount, txnNote);
    setShowTxnModal(false);
  };

  const submitAddCustomer = (e) => {
    e.preventDefault();
    if (!newCustName.trim()) return;
    onAddCustomer({
      customer_name: newCustName.trim(),
      phone: newCustPhone.trim(),
      initial_balance: parseFloat(newCustBalance) || 0,
      notes: newCustNotes.trim()
    });
    setNewCustName('');
    setNewCustPhone('');
    setNewCustBalance('0');
    setNewCustNotes('');
    setShowAddCustomerModal(false);
  };

  return (
    <div className="glass-panel rounded-3xl p-5 lg:p-6 border border-slate-800 shadow-xl flex flex-col h-full">
      
      {/* Header & KPI Summary */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-4">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-100 flex items-center space-x-2">
              <span>डिजिटल खाता बही (Khata & Udhaar Ledger)</span>
            </h3>
            <p className="text-[11px] text-slate-400">
              बोलकर उधारी/जमा दर्ज करें (e.g. "रमेश को 400 रुपये उधार लिखो")
            </p>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={() => setShowAddCustomerModal(true)}
          className="py-1.5 px-3 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center space-x-1 cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>+ नया खाता जोड़ें</span>
        </button>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-slate-900/80 border border-amber-500/30 rounded-2xl p-3.5 flex items-center justify-between">
          <div>
            <p className="text-[11px] text-slate-400 font-medium">कुल मार्केट उधारी (Total Outstanding):</p>
            <p className="text-xl font-black text-amber-400 mt-0.5">₹{totalUdhaar.toFixed(2)}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 flex items-center justify-between">
          <div>
            <p className="text-[11px] text-slate-400 font-medium">उधारी वाले ग्राहक (Debtor Accounts):</p>
            <p className="text-xl font-black text-slate-100 mt-0.5">{totalDebtors} <span className="text-xs font-normal text-slate-400">लोग</span></p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800 text-slate-300">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Search Input */}
      <div className="relative mb-3">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="ग्राहक खोजें (Search by customer name or phone)..."
          className="w-full bg-slate-900 border border-slate-700 focus:border-orange-500 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
        />
      </div>

      {/* Customer List */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-2.5 max-h-[360px]">
        {filteredCustomers.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-xs">
            कोई खाता नहीं मिला। "+ नया खाता जोड़ें" बटन दबाकर नया ग्राहक जोड़ें।
          </div>
        ) : (
          filteredCustomers.map(c => {
            const hasDebt = c.balance > 0;
            return (
              <div
                key={c.id}
                className="bg-slate-900/70 hover:bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-all"
              >
                <div>
                  <div className="flex items-center space-x-2">
                    <h4 className="text-sm font-bold text-slate-100 font-hindi">
                      {c.customer_name}
                    </h4>
                    {c.phone && (
                      <span className="text-[10px] text-slate-400 flex items-center space-x-0.5 bg-slate-800 px-1.5 py-0.5 rounded">
                        <Phone className="w-2.5 h-2.5" />
                        <span>{c.phone}</span>
                      </span>
                    )}
                  </div>
                  {c.notes && (
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1 font-hindi">
                      {c.notes}
                    </p>
                  )}
                </div>

                <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end">
                  <div className="text-left sm:text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      {hasDebt ? 'उधार बाकी (Pending)' : 'हिसाब चुकता'}
                    </span>
                    <span className={`text-base font-black ${hasDebt ? 'text-amber-400' : 'text-emerald-400'}`}>
                      ₹{c.balance.toFixed(2)}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    {/* Record Payment (जमा) */}
                    <button
                      onClick={() => handleOpenTxn(c, 'payment')}
                      title="Record Payment / जमा लें"
                      className="py-1.5 px-2.5 bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-white border border-emerald-500/30 rounded-xl text-xs font-bold transition-all flex items-center space-x-1 cursor-pointer"
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5" />
                      <span>जमा</span>
                    </button>

                    {/* Record Credit (उधार) */}
                    <button
                      onClick={() => handleOpenTxn(c, 'credit')}
                      title="Give Credit / उधार दें"
                      className="py-1.5 px-2.5 bg-amber-500/20 hover:bg-amber-500 text-amber-400 hover:text-white border border-amber-500/30 rounded-xl text-xs font-bold transition-all flex items-center space-x-1 cursor-pointer"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      <span>उधार</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal: Record Transaction (Payment / Credit) */}
      {showTxnModal && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="glass-panel border border-slate-700 rounded-3xl p-6 w-full max-w-md shadow-2xl">
            <h4 className="text-base font-bold text-slate-100 flex items-center space-x-2">
              {txnType === 'payment' ? (
                <>
                  <span className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
                    <ArrowDownLeft className="w-4 h-4" />
                  </span>
                  <span>नकद जमा दर्ज करें (Receive Payment)</span>
                </>
              ) : (
                <>
                  <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                  <span>उधार राशन दर्ज करें (Give Credit)</span>
                </>
              )}
            </h4>

            <p className="text-xs text-slate-400 mt-1">
              ग्राहक: <strong className="text-slate-200">{selectedCustomer.customer_name}</strong> • वर्तमान बाकी: <span className="text-amber-400 font-bold">₹{selectedCustomer.balance}</span>
            </p>

            <form onSubmit={submitTxn} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  राशि (Amount in ₹):
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    autoFocus
                    value={txnAmount}
                    onChange={(e) => setTxnAmount(e.target.value)}
                    placeholder="e.g. 500"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-8 pr-3 py-2 text-sm text-slate-100 font-bold focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  विवरण / नोट (Note):
                </label>
                <input
                  type="text"
                  value={txnNote}
                  onChange={(e) => setTxnNote(e.target.value)}
                  placeholder="e.g. शाम का राशन या कैश जमा"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTxnModal(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
                >
                  रद्द करें (Cancel)
                </button>
                <button
                  type="submit"
                  className={`flex-1 py-2 rounded-xl text-white text-xs font-bold shadow-md cursor-pointer ${
                    txnType === 'payment'
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : 'bg-amber-600 hover:bg-amber-500'
                  }`}
                >
                  पुष्टि करें (Confirm)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add New Customer */}
      {showAddCustomerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="glass-panel border border-slate-700 rounded-3xl p-6 w-full max-w-md shadow-2xl">
            <h4 className="text-base font-bold text-slate-100 flex items-center space-x-2">
              <UserPlus className="w-5 h-5 text-orange-400" />
              <span>नया ग्राहक खाता जोड़ें (Add Khata Account)</span>
            </h4>

            <form onSubmit={submitAddCustomer} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  ग्राहक का नाम (Customer Name) *:
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="e.g. शर्मा जी (पड़ोस वाले)"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:border-orange-500 focus:outline-none font-hindi"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  मोबाइल नंबर (Phone Number):
                </label>
                <input
                  type="tel"
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  प्रारंभिक उधारी बाकी (Initial Balance ₹):
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={newCustBalance}
                  onChange={(e) => setNewCustBalance(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  टिप्पणी / पता (Notes):
                </label>
                <input
                  type="text"
                  value={newCustNotes}
                  onChange={(e) => setNewCustNotes(e.target.value)}
                  placeholder="e.g. मकान नं 12, महीने के 1 को वेतन"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddCustomerModal(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700"
                >
                  रद्द करें (Cancel)
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold shadow-md cursor-pointer"
                >
                  खाता बनाएं (Save Account)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
