import React, { useState } from 'react';
import { 
  ShoppingCart, Trash2, Plus, Minus, CreditCard, Banknote, 
  BookOpen, Receipt, CheckCircle, UserCheck, AlertCircle, Sparkles 
} from 'lucide-react';

export default function BillingPOS({
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onCheckout,
  khataCustomers,
  isCheckingOut
}) {
  const [customerName, setCustomerName] = useState('Walk-in Customer / नकद ग्राहक');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash'); // Cash, UPI, Khata
  const [discount, setDiscount] = useState(0);

  const subtotal = cartItems.reduce((acc, item) => acc + (item.quantity * item.price), 0);
  const totalAmount = Math.max(0, subtotal - (parseFloat(discount) || 0));

  const handleFinalize = () => {
    if (cartItems.length === 0) return;
    onCheckout({
      items: cartItems.map(it => ({
        product_id: it.product_id,
        product_name: `${it.name_hi} / ${it.name_en}`,
        quantity: it.quantity,
        unit: it.unit,
        unit_price: it.price
      })),
      customer_name: customerName,
      customer_phone: customerPhone,
      payment_mode: paymentMode,
      discount: parseFloat(discount) || 0
    });
  };

  const handleSelectKhataCustomer = (e) => {
    const custId = e.target.value;
    if (!custId) {
      setCustomerName('Walk-in Customer / नकद ग्राहक');
      setCustomerPhone('');
      return;
    }
    const selected = khataCustomers.find(c => String(c.id) === String(custId));
    if (selected) {
      setCustomerName(selected.customer_name);
      setCustomerPhone(selected.phone || '');
      // If customer selected, default payment can be Khata or left as user chooses
      if (paymentMode === 'Cash') {
        setPaymentMode('Khata');
      }
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-5 lg:p-6 flex flex-col h-full border border-slate-800 shadow-xl">
      
      {/* POS Cart Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-orange-500/10 text-orange-400 rounded-xl border border-orange-500/20">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-100 flex items-center space-x-2">
              <span>सक्रिय बिल (Active POS Bill)</span>
              {cartItems.length > 0 && (
                <span className="bg-orange-500 text-white text-[11px] font-black px-2 py-0.5 rounded-full">
                  {cartItems.length}
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-400">
              बोलकर या क्लिक करके सामान जोड़ें
            </p>
          </div>
        </div>

        {cartItems.length > 0 && (
          <button
            onClick={onClearCart}
            title="Clear all items from bill"
            className="text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 px-2.5 py-1.5 rounded-xl border border-red-500/20 transition-all flex items-center space-x-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>खाली करें (Clear)</span>
          </button>
        )}
      </div>

      {/* Cart Items List */}
      <div className="flex-1 overflow-y-auto pr-1 max-h-[380px] min-h-[180px] space-y-2.5">
        {cartItems.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-800/80 rounded-2xl bg-slate-900/30">
            <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center text-slate-500 mb-2">
              <ShoppingCart className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-300 font-hindi">
              बिल खाली है (Cart is Empty)
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs">
              माइक पर बोलें: <span className="text-orange-400">"2 किलो चीनी और 1 पैकेट मैगी"</span> या कैटलॉग से सामान चुनें
            </p>
          </div>
        ) : (
          cartItems.map((item, idx) => (
            <div
              key={idx}
              className="bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-slate-700/80 rounded-2xl p-3 flex items-center justify-between transition-all"
            >
              <div className="flex-1 min-w-0 pr-3">
                <div className="flex items-center space-x-1.5">
                  <h4 className="text-sm font-bold text-slate-100 truncate font-hindi">
                    {item.name_hi}
                  </h4>
                </div>
                <p className="text-xs text-slate-400 truncate">
                  {item.name_en} • ₹{item.price} / {item.unit}
                </p>
              </div>

              {/* Quantity Adjusters */}
              <div className="flex items-center space-x-2 shrink-0">
                <div className="flex items-center bg-slate-950 border border-slate-800 rounded-xl p-0.5">
                  <button
                    onClick={() => onUpdateQuantity(item.product_id, Math.max(0.25, item.quantity - (item.unit === 'kg' ? 0.5 : 1)))}
                    className="p-1 hover:bg-slate-800 text-slate-300 rounded-lg transition-colors cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 text-xs font-bold text-orange-400 min-w-[42px] text-center">
                    {item.quantity} <span className="text-[10px] text-slate-500">{item.unit}</span>
                  </span>
                  <button
                    onClick={() => onUpdateQuantity(item.product_id, item.quantity + (item.unit === 'kg' ? 0.5 : 1))}
                    className="p-1 hover:bg-slate-800 text-slate-300 rounded-lg transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-right min-w-[65px]">
                  <p className="text-sm font-black text-slate-100">
                    ₹{(item.quantity * item.price).toFixed(2)}
                  </p>
                </div>

                <button
                  onClick={() => onRemoveItem(item.product_id)}
                  className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Customer & Payment Mode Selection */}
      <div className="mt-4 pt-4 border-t border-slate-800 space-y-3">
        
        {/* Customer Select / Input */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
            ग्राहक का नाम (Customer / Khata Account):
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              onChange={handleSelectKhataCustomer}
              className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-orange-500 cursor-pointer"
            >
              <option value="">-- नकद ग्राहक (Walk-in Customer) --</option>
              {khataCustomers.map(c => (
                <option key={c.id} value={c.id}>
                  {c.customer_name} (बाकी: ₹{c.balance})
                </option>
              ))}
            </select>

            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="ग्राहक का नाम"
              className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-orange-500 font-hindi"
            />
          </div>
        </div>

        {/* Payment Mode Selector */}
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">
            भुगतान का माध्यम (Payment Mode):
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setPaymentMode('Cash')}
              className={`flex items-center justify-center space-x-1.5 py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                paymentMode === 'Cash'
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 ring-1 ring-emerald-500/40'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
              }`}
            >
              <Banknote className="w-3.5 h-3.5" />
              <span>नकद (Cash)</span>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMode('UPI')}
              className={`flex items-center justify-center space-x-1.5 py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                paymentMode === 'UPI'
                  ? 'bg-blue-500/20 text-blue-400 border-blue-500/40 ring-1 ring-blue-500/40'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>UPI / QR</span>
            </button>

            <button
              type="button"
              onClick={() => setPaymentMode('Khata')}
              className={`flex items-center justify-center space-x-1.5 py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                paymentMode === 'Khata'
                  ? 'bg-amber-500/20 text-amber-400 border-amber-500/40 ring-1 ring-amber-500/40'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>उधार (Khata)</span>
            </button>
          </div>
        </div>

        {/* Pricing Summary */}
        <div className="bg-slate-950/80 rounded-2xl p-3 border border-slate-800/80 space-y-1.5">
          <div className="flex justify-between text-xs text-slate-400">
            <span>उप-कुल (Subtotal):</span>
            <span className="font-semibold text-slate-200">₹{subtotal.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-center text-xs text-slate-400">
            <span>छूट (Discount ₹):</span>
            <input
              type="number"
              min="0"
              value={discount}
              onChange={(e) => setDiscount(Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-20 bg-slate-900 border border-slate-700 rounded-lg px-2 py-0.5 text-right text-xs text-amber-400 focus:outline-none focus:border-orange-500"
            />
          </div>
          <div className="border-t border-slate-800 pt-2 mt-1 flex justify-between items-center">
            <span className="text-sm font-bold text-slate-100">कुल राशि (Net Payable):</span>
            <span className="text-xl font-black text-orange-400">₹{totalAmount.toFixed(2)}</span>
          </div>
        </div>

        {/* Checkout Button */}
        <button
          onClick={handleFinalize}
          disabled={cartItems.length === 0 || isCheckingOut}
          className="w-full py-3.5 bg-gradient-to-r from-orange-600 via-amber-600 to-orange-500 hover:from-orange-500 hover:to-amber-500 disabled:opacity-40 text-white rounded-2xl font-bold text-sm lg:text-base transition-all shadow-lg shadow-orange-600/30 flex items-center justify-center space-x-2 cursor-pointer"
        >
          {isCheckingOut ? (
            <>
              <Sparkles className="w-5 h-5 animate-spin" />
              <span>बिल जनरेट हो रहा है...</span>
            </>
          ) : (
            <>
              <Receipt className="w-5 h-5" />
              <span>पक्का बिल बनाएं (Generate Bill) • ₹{totalAmount.toFixed(2)}</span>
            </>
          )}
        </button>

      </div>
    </div>
  );
}
