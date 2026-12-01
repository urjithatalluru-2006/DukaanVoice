import React, { useState, useEffect, useRef, useCallback } from 'react';
import Header from './components/Header';
import VoiceOrb from './components/VoiceOrb';
import BillingPOS from './components/BillingPOS';
import ProductCatalog from './components/ProductCatalog';
import KhataLedger from './components/KhataLedger';
import InvoiceModal from './components/InvoiceModal';
import SettingsModal from './components/SettingsModal';
import { useVoiceRecorder } from './hooks/useVoiceRecorder';
import { getApiUrl } from './config/api';
import { getStrings } from './config/i18n';
import { ShoppingBag, Package, BookOpen, History, IndianRupee, Sparkles, TrendingUp, AlertCircle } from 'lucide-react';

export default function App() {
  const [products, setProducts] = useState([]);
  const [khataCustomers, setKhataCustomers] = useState([]);
  const [recentSales, setRecentSales] = useState([]);
  const [cartItems, setCartItems] = useState([]);
  const [activeTab, setActiveTab] = useState('pos'); // 'pos', 'catalog', 'khata', 'history'
  const [activeLanguage, setActiveLanguage] = useState(() => {
    try {
      return localStorage.getItem('dukaanvoice_lang') || 'hi-IN';
    } catch {
      return 'hi-IN';
    }
  });
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [geminiConfigured, setGeminiConfigured] = useState(false);

  const t = getStrings(activeLanguage);

  const handleLanguageChange = (langCode) => {
    setActiveLanguage(langCode);
    try {
      localStorage.setItem('dukaanvoice_lang', langCode);
    } catch {
      // ignore storage errors
    }
  };
  const [isProcessing, setIsProcessing] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [invoiceData, setInvoiceData] = useState(null);
  const [lastSpokenResponse, setLastSpokenResponse] = useState('');
  const [lastTranscript, setLastTranscript] = useState('');
  const [stats, setStats] = useState({
    today_sales_revenue: 0,
    today_sales_count: 0,
    total_pending_udhaar: 0
  });

  const activeAudioRef = useRef(null);

  // Play audio helper
  const playAuditoryResponse = useCallback((audioBase64, fallbackText) => {
    if (!soundEnabled) return;

    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
    }

    if (audioBase64) {
      const audio = new Audio(audioBase64);
      activeAudioRef.current = audio;
      audio.play().catch(e => console.warn('Audio play error:', e));
    } else if (fallbackText && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(fallbackText);
      utterance.lang = activeLanguage || 'hi-IN';
      window.speechSynthesis.speak(utterance);
    }
  }, [soundEnabled, activeLanguage]);

  // Load Data from Backend APIs
  const fetchProducts = async () => {
    try {
      const res = await fetch(getApiUrl('/api/products'));
      const data = await res.json();
      setProducts(data.products || []);
    } catch (e) {
      console.error('Error fetching products:', e);
    }
  };

  const fetchKhata = async () => {
    try {
      const res = await fetch(getApiUrl('/api/khata'));
      const data = await res.json();
      setKhataCustomers(data.customers || []);
    } catch (e) {
      console.error('Error fetching khata:', e);
    }
  };

  const fetchSales = async () => {
    try {
      const res = await fetch(getApiUrl('/api/sales'));
      const data = await res.json();
      setRecentSales(data.sales || []);
    } catch (e) {
      console.error('Error fetching sales:', e);
    }
  };

  const fetchStatus = async () => {
    try {
      const res = await fetch(getApiUrl('/api/status'));
      const data = await res.json();
      setGeminiConfigured(Boolean(data.gemini_configured));
      if (data.stats) {
        setStats(data.stats);
      }
    } catch (e) {
      console.error('Error fetching status:', e);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchKhata();
    fetchSales();
    fetchStatus();
  }, []);

  // Voice command execution dispatcher
  const executeParsedVoiceCommand = useCallback((parsedResult) => {
    const { intent, entities, message, audio_response, transcript } = parsedResult;

    setLastTranscript(transcript || '');
    setLastSpokenResponse(message || '');
    if (audio_response || message) {
      playAuditoryResponse(audio_response, message);
    }

    switch (intent) {
      case 'ADD_TO_CART': {
        const newItems = entities.items || [];
        if (newItems.length > 0) {
          setCartItems(prev => {
            const updated = [...prev];
            newItems.forEach(item => {
              const existingIdx = updated.findIndex(u => u.product_id === item.product_id);
              if (existingIdx >= 0) {
                updated[existingIdx].quantity += item.quantity;
              } else {
                updated.push({
                  product_id: item.product_id,
                  name_en: item.name_en,
                  name_hi: item.name_hi,
                  price: item.price,
                  quantity: item.quantity,
                  unit: item.unit
                });
              }
            });
            return updated;
          });
          setActiveTab('pos');
        }
        break;
      }

      case 'REMOVE_FROM_CART': {
        const prod = entities.product;
        if (prod) {
          setCartItems(prev => prev.filter(it => it.product_id !== prod.id));
        }
        break;
      }

      case 'CLEAR_CART': {
        setCartItems([]);
        break;
      }

      case 'CHECKOUT': {
        setActiveTab('pos');
        break;
      }

      case 'CHECK_STOCK': {
        setActiveTab('catalog');
        break;
      }

      case 'ADD_STOCK': {
        fetchProducts();
        setActiveTab('catalog');
        break;
      }

      case 'CHECK_PRICE': {
        setActiveTab('catalog');
        break;
      }

      case 'KHATA_CREDIT':
      case 'KHATA_PAYMENT':
      case 'KHATA_BALANCE': {
        fetchKhata();
        fetchStatus();
        setActiveTab('khata');
        break;
      }

      case 'DAILY_SALES': {
        fetchSales();
        fetchStatus();
        setActiveTab('history');
        break;
      }

      default:
        break;
    }
  }, [playAuditoryResponse]);

  // Audio recording completion handler
  const handleRecordingComplete = async (audioBlob, interimText) => {
    setIsProcessing(true);
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'mic_recording.webm');
      formData.append('language_code', activeLanguage);

      const res = await fetch(getApiUrl('/api/voice/process-audio'), {
        method: 'POST',
        body: formData
      });

      const data = await res.json();
      if (data.success) {
        executeParsedVoiceCommand(data);
      } else {
        // Fallback to text processing if interim text was detected
        if (interimText && interimText.trim()) {
          handleProcessTextCommand(interimText.trim());
        } else {
          setLastSpokenResponse(data.message || 'आवाज़ स्पष्ट नहीं थी, पुनः बोलें');
          if (data.audio_response) {
            playAuditoryResponse(data.audio_response, data.message);
          }
        }
      }
    } catch (e) {
      console.error('Audio processing error:', e);
      // Fallback
      if (interimText && interimText.trim()) {
        handleProcessTextCommand(interimText.trim());
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const {
    isRecording,
    audioLevel,
    liveTranscript,
    recordingDuration,
    toggleRecording
  } = useVoiceRecorder({
    onRecordingComplete: handleRecordingComplete,
    language: activeLanguage
  });

  // Direct text processing handler
  const handleProcessTextCommand = async (text) => {
    if (!text.trim()) return;
    setIsProcessing(true);
    try {
      const res = await fetch(getApiUrl('/api/voice/process-text'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.trim(),
          language_code: activeLanguage
        })
      });
      const data = await res.json();
      if (data.success) {
        executeParsedVoiceCommand(data);
      }
    } catch (e) {
      console.error('Text command error:', e);
    } finally {
      setIsProcessing(false);
    }
  };

  // Cart operations
  const handleAddToCart = (product) => {
    setCartItems(prev => {
      const existing = prev.find(i => i.product_id === product.id);
      if (existing) {
        return prev.map(i => i.product_id === product.id ? { ...i, quantity: i.quantity + (product.unit === 'kg' ? 0.5 : 1) } : i);
      }
      return [...prev, {
        product_id: product.id,
        name_en: product.name_en,
        name_hi: product.name_hi,
        price: product.price,
        quantity: 1,
        unit: product.unit
      }];
    });
  };

  const handleUpdateQuantity = (productId, newQty) => {
    if (newQty <= 0) {
      handleRemoveItem(productId);
      return;
    }
    setCartItems(prev => prev.map(i => i.product_id === productId ? { ...i, quantity: newQty } : i));
  };

  const handleRemoveItem = (productId) => {
    setCartItems(prev => prev.filter(i => i.product_id !== productId));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  // Checkout and Generate Invoice
  const handleCheckout = async (billPayload) => {
    setIsCheckingOut(true);
    try {
      const res = await fetch(getApiUrl('/api/sales'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...billPayload,
          voice_command: lastTranscript
        })
      });

      const data = await res.json();
      if (data.success) {
        setInvoiceData({
          ...data,
          items: billPayload.items
        });
        setCartItems([]);
        fetchProducts();
        fetchKhata();
        fetchSales();
        fetchStatus();
        if (data.audio_response) {
          playAuditoryResponse(data.audio_response, data.message);
        }
      } else {
        alert('बिल बनाने में त्रुटि: ' + (data.error || 'Unknown error'));
      }
    } catch (e) {
      console.error('Checkout error:', e);
      alert('Network or server error during checkout');
    } finally {
      setIsCheckingOut(false);
    }
  };

  // Khata operations
  const handleAddKhataCustomer = async (custData) => {
    try {
      const res = await fetch(getApiUrl('/api/khata'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(custData)
      });
      const data = await res.json();
      if (data.success) {
        fetchKhata();
        fetchStatus();
      }
    } catch (e) {
      console.error('Add customer error:', e);
    }
  };

  const handleRecordKhataTransaction = async (customerId, type, amount, note) => {
    try {
      const res = await fetch(getApiUrl(`/api/khata/${customerId}/transaction`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, amount, note })
      });
      const data = await res.json();
      if (data.success) {
        fetchKhata();
        fetchStatus();
        if (data.audio_response) {
          playAuditoryResponse(data.audio_response, data.message);
        }
      }
    } catch (e) {
      console.error('Record txn error:', e);
    }
  };

  const handleUpdateStock = async (productId, addQuantity) => {
    try {
      const product = products.find(p => p.id === productId);
      if (!product) return;
      const res = await fetch(getApiUrl(`/api/products/${productId}`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stock_quantity: product.stock_quantity + addQuantity
        })
      });
      const data = await res.json();
      if (data.success) {
        fetchProducts();
      }
    } catch (e) {
      console.error('Update stock error:', e);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col antialiased selection:bg-orange-500 selection:text-white">
      
      {/* Top App Header */}
      <Header
        geminiConfigured={geminiConfigured}
        activeLanguage={activeLanguage}
        onLanguageChange={handleLanguageChange}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled(prev => !prev)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        isProcessing={isProcessing}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* KPI Header Stats Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="glass-panel p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{t.todaySales}</p>
              <p className="text-lg font-black text-emerald-400 mt-0.5">₹{stats.today_sales_revenue?.toFixed(2) || '0.00'}</p>
            </div>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>

          <div className="glass-panel p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{t.todayInvoices}</p>
              <p className="text-lg font-black text-slate-100 mt-0.5">{stats.today_sales_count || 0}</p>
            </div>
            <div className="p-2 rounded-xl bg-slate-800 text-slate-300">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>

          <div className="glass-panel p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{t.totalUdhaar}</p>
              <p className="text-lg font-black text-amber-400 mt-0.5">₹{stats.total_pending_udhaar?.toFixed(2) || '0.00'}</p>
            </div>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>

          <div className="glass-panel p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{t.catalogCount}</p>
              <p className="text-lg font-black text-orange-400 mt-0.5">{products.length} <span className="text-xs font-normal text-slate-400">{t.itemsLabel}</span></p>
            </div>
            <div className="p-2 rounded-xl bg-orange-500/10 text-orange-400">
              <Package className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* PRIMARY VOICE ASSISTANT ORB (Centerpiece) */}
        <VoiceOrb
          language={activeLanguage}
          isRecording={isRecording}
          audioLevel={audioLevel}
          liveTranscript={liveTranscript}
          recordingDuration={recordingDuration}
          onToggleRecording={toggleRecording}
          isProcessing={isProcessing}
          lastSpokenResponse={lastSpokenResponse}
          lastTranscript={lastTranscript}
          onProcessTextCommand={handleProcessTextCommand}
        />

        {/* Tabs Navigation */}
        <div className="flex items-center space-x-2 border-b border-slate-800 pb-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('pos')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'pos'
                ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30'
                : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{t.tabPos}</span>
            {cartItems.length > 0 && (
              <span className="bg-white text-orange-600 px-1.5 py-0.2 rounded-full text-[10px] font-black">
                {cartItems.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('catalog')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'catalog'
                ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30'
                : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>{t.tabCatalog}</span>
          </button>

          <button
            onClick={() => setActiveTab('khata')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'khata'
                ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30'
                : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>{t.tabKhata}</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'history'
                ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30'
                : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <History className="w-4 h-4" />
            <span>{t.tabHistory}</span>
          </button>
        </div>

        {/* Tab Content Panes */}
        <div className="transition-all">
          
          {/* 1. POS Billing View */}
          {activeTab === 'pos' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7">
                <BillingPOS
                  language={activeLanguage}
                  cartItems={cartItems}
                  onUpdateQuantity={handleUpdateQuantity}
                  onRemoveItem={handleRemoveItem}
                  onClearCart={handleClearCart}
                  onCheckout={handleCheckout}
                  khataCustomers={khataCustomers}
                  isCheckingOut={isCheckingOut}
                />
              </div>

              {/* Quick Catalog Side view for easy click-to-add */}
              <div className="lg:col-span-5">
                <ProductCatalog
                  language={activeLanguage}
                  products={products}
                  onAddToCart={handleAddToCart}
                  onUpdateStock={handleUpdateStock}
                />
              </div>
            </div>
          )}

          {/* 2. Full Catalog View */}
          {activeTab === 'catalog' && (
            <div className="h-[650px]">
              <ProductCatalog
                language={activeLanguage}
                products={products}
                onAddToCart={handleAddToCart}
                onUpdateStock={handleUpdateStock}
              />
            </div>
          )}

          {/* 3. Khata Ledger View */}
          {activeTab === 'khata' && (
            <div className="h-[650px]">
              <KhataLedger
                language={activeLanguage}
                customers={khataCustomers}
                onAddCustomer={handleAddKhataCustomer}
                onRecordTransaction={handleRecordKhataTransaction}
                onRefresh={fetchKhata}
              />
            </div>
          )}

          {/* 4. Sales History View */}
          {activeTab === 'history' && (
            <div className="glass-panel rounded-3xl p-6 border border-slate-800 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="font-bold text-slate-100 flex items-center space-x-2">
                  <History className="w-5 h-5 text-orange-400" />
                  <span>{t.recentInvoices}</span>
                </h3>
                <span className="text-xs text-slate-400">{recentSales.length} {t.totalBills}</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/80 text-slate-400 font-semibold uppercase tracking-wider">
                    <tr>
                      <th className="p-3">बिल नं (Invoice)</th>
                      <th className="p-3">ग्राहक (Customer)</th>
                      <th className="p-3">सामान विवरण (Items)</th>
                      <th className="p-3">माध्यम (Mode)</th>
                      <th className="p-3">कुल राशि (Total)</th>
                      <th className="p-3">तारीख व समय (Date)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {recentSales.map(sale => (
                      <tr key={sale.id} className="hover:bg-slate-900/50 transition-colors">
                        <td className="p-3 font-mono font-bold text-orange-400">{sale.invoice_number}</td>
                        <td className="p-3 text-slate-200 font-hindi">{sale.customer_name}</td>
                        <td className="p-3 text-slate-400 max-w-xs truncate font-hindi">{sale.items_summary || 'Items'}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            sale.payment_mode === 'Cash' ? 'bg-emerald-500/20 text-emerald-400' :
                            sale.payment_mode === 'UPI' ? 'bg-blue-500/20 text-blue-400' :
                            'bg-amber-500/20 text-amber-400'
                          }`}>
                            {sale.payment_mode}
                          </span>
                        </td>
                        <td className="p-3 font-black text-slate-100">₹{sale.total_amount?.toFixed(2)}</td>
                        <td className="p-3 text-slate-400 font-mono text-[11px]">{new Date(sale.created_at).toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>

      </main>

      {/* Invoice Receipt Modal */}
      {invoiceData && (
        <InvoiceModal
          invoiceData={invoiceData}
          onClose={() => setInvoiceData(null)}
        />
      )}

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSaveConfig={fetchStatus}
        currentStatus={geminiConfigured}
      />

      {/* Footer Branding */}
      <footer className="w-full border-t border-slate-900 py-4 px-6 text-center text-xs text-slate-500">
        <p>
          DukaanVoice (दुकान वॉयस) • Multilingual Voice-First Kirana POS & Ledger Assistant • Powered by Google Gemini & Python Flask
        </p>
      </footer>

    </div>
  );
}
