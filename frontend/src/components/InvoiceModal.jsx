import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, Printer, Share2, X, Store, Sparkles, QrCode } from 'lucide-react';

export default function InvoiceModal({
  invoiceData,
  onClose
}) {
  useEffect(() => {
    // Fire celebratory confetti when invoice pops up!
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (e) {
      // ignore
    }
  }, []);

  if (!invoiceData) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = () => {
    const text = `*दुकान रसीद (DukaanVoice Receipt)*%0Aबिल नं: ${invoiceData.invoice_number}%0Aग्राहक: ${invoiceData.customer_name}%0Aकुल राशि: ₹${invoiceData.total_amount}%0Aभुगतान: ${invoiceData.payment_mode}%0Aधन्यवाद! पुनः पधारें!`;
    const url = `https://api.whatsapp.com/send?text=${text}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
      <div className="glass-panel border border-slate-700 rounded-3xl p-6 lg:p-8 w-full max-w-lg shadow-2xl relative max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full bg-slate-900 border border-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Success Banner */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 mb-3 animate-bounce">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-black text-slate-100 font-hindi">
            बिल सफलतापूर्वक बन गया!
          </h3>
          <p className="text-xs text-emerald-400 font-medium mt-0.5">
            Bill Generated & Stock Updated in SQLite
          </p>
        </div>

        {/* Printable Receipt Paper Container */}
        <div id="printable-receipt" className="bg-white text-slate-900 rounded-2xl p-6 shadow-xl border border-slate-200 font-mono text-xs">
          
          {/* Shop Header */}
          <div className="text-center border-b border-dashed border-slate-300 pb-3 mb-3">
            <h2 className="text-base font-black tracking-wide text-slate-900 font-sans">
              श्री गणेश किराना एवं जनरल स्टोर
            </h2>
            <p className="text-[11px] text-slate-600">
              Shree Ganesh Kirana Store • Main Market Road
            </p>
            <p className="text-[10px] text-slate-500">
              GSTIN: 07AAAPG1234F1Z8 • Phone: +91 98765 43210
            </p>
          </div>

          {/* Invoice Meta */}
          <div className="flex justify-between text-[11px] text-slate-700 mb-3 pb-2 border-b border-dashed border-slate-200">
            <div>
              <p><strong>बिल नं:</strong> {invoiceData.invoice_number}</p>
              <p><strong>ग्राहक:</strong> {invoiceData.customer_name}</p>
            </div>
            <div className="text-right">
              <p><strong>तारीख:</strong> {new Date().toLocaleDateString('en-IN')}</p>
              <p><strong>माध्यम:</strong> {invoiceData.payment_mode}</p>
            </div>
          </div>

          {/* Items Table */}
          <div className="border-b border-dashed border-slate-300 pb-3 mb-3">
            <div className="flex justify-between font-bold text-slate-800 pb-1 mb-1 border-b border-slate-200">
              <span className="w-1/2">सामान (Item)</span>
              <span className="w-1/4 text-center">मात्रा</span>
              <span className="w-1/4 text-right">रुपये</span>
            </div>

            {invoiceData.items && invoiceData.items.map((item, i) => (
              <div key={i} className="flex justify-between py-1 text-slate-700">
                <span className="w-1/2 truncate font-sans text-[11px]">{item.product_name}</span>
                <span className="w-1/4 text-center">{item.quantity} {item.unit}</span>
                <span className="w-1/4 text-right font-bold">₹{(item.quantity * item.unit_price).toFixed(2)}</span>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="space-y-1 text-right text-[11px] text-slate-700 mb-4">
            <div className="flex justify-between">
              <span>उप-कुल (Subtotal):</span>
              <span>₹{invoiceData.subtotal?.toFixed(2) || invoiceData.total_amount?.toFixed(2)}</span>
            </div>
            {invoiceData.discount > 0 && (
              <div className="flex justify-between text-emerald-600 font-bold">
                <span>छूट (Discount):</span>
                <span>-₹{invoiceData.discount?.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-black text-slate-900 border-t border-slate-800 pt-1 mt-1 font-sans">
              <span>कुल देय राशि (Total Paid):</span>
              <span className="text-base text-orange-600">₹{invoiceData.total_amount?.toFixed(2)}</span>
            </div>
          </div>

          {/* Footer Barcode / Note */}
          <div className="text-center pt-2 border-t border-dashed border-slate-300 text-[10px] text-slate-500">
            <p className="font-sans font-semibold">धन्यवाद! पुनः पधारें • DukaanVoice Smart AI POS</p>
            <p className="text-[9px] mt-0.5 tracking-widest uppercase">*** INVOICE VERIFIED BY GOOGLE GEMINI AI ***</p>
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            onClick={handlePrint}
            className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>प्रिंट रसीद (Print)</span>
          </button>

          <button
            onClick={handleWhatsAppShare}
            className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 shadow-md shadow-emerald-600/20 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>WhatsApp शेयर</span>
          </button>
        </div>

        <button
          onClick={onClose}
          className="mt-3 w-full py-2.5 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
        >
          नया बिल शुरू करें (Start New Bill)
        </button>

      </div>
    </div>
  );
}
