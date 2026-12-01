import React, { useState } from 'react';
import { Package, Search, Plus, AlertTriangle, Check, Layers, ArrowUpRight } from 'lucide-react';
import { getStrings } from '../config/i18n';

export default function ProductCatalog({ 
  language = 'hi-IN',
  products, 
  onAddToCart,
  onUpdateStock
}) {
  const t = getStrings(language);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = [
    'All',
    'Grains & Flours',
    'Daily Essentials',
    'Cooking Oils',
    'Snacks & Instant',
    'Dairy Products',
    'Spices & Masala',
    'Beverages',
    'Personal Care',
    'Cleaning & Household'
  ];

  const filteredProducts = products.filter(p => {
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    const term = searchTerm.toLowerCase();
    const matchesSearch = !term || 
      p.name_en.toLowerCase().includes(term) || 
      p.name_hi.toLowerCase().includes(term) ||
      (p.aliases && p.aliases.toLowerCase().includes(term));
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="glass-panel rounded-3xl p-5 lg:p-6 border border-slate-800 shadow-xl flex flex-col h-full">
      
      {/* Header and Search */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-4">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-100 flex items-center space-x-2">
              <span>{t.catalogTitle}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-mono">
                {products.length} {t.itemsLabel}
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">
              {t.catalogHint}
            </p>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t.searchItemsPlaceholder}
            className="w-full bg-slate-900 border border-slate-700 focus:border-orange-500 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-2.5 mb-3 scrollbar-none">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === cat
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/30'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800 hover:border-slate-700'
            }`}
          >
            {cat === 'All' ? t.allCategories : cat}
          </button>
        ))}
      </div>

      {/* Products Grid */}
      <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[480px]">
        {filteredProducts.map(p => {
          const isLowStock = p.stock_quantity <= p.min_stock_alert;
          return (
            <div
              key={p.id}
              className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between ${
                isLowStock
                  ? 'bg-amber-950/20 border-amber-500/30 hover:border-amber-500/60'
                  : 'bg-slate-900/60 hover:bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-1">
                  <h4 className="text-sm font-bold text-slate-100 font-hindi line-clamp-1">
                    {p.name_hi}
                  </h4>
                  {isLowStock ? (
                    <span className="flex items-center space-x-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-red-500/20 text-red-400 border border-red-500/30 shrink-0">
                      <AlertTriangle className="w-2.5 h-2.5" />
                      <span>{t.lowStock}</span>
                    </span>
                  ) : (
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                      {t.available}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">
                  {p.name_en}
                </p>

                <div className="flex items-center justify-between mt-2.5">
                  <div>
                    <span className="text-base font-black text-amber-400">
                      ₹{p.price}
                    </span>
                    <span className="text-[11px] text-slate-500 ml-1">
                      / {p.unit}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {t.stockLabel} <strong className={isLowStock ? 'text-red-400 font-black' : 'text-slate-200'}>{p.stock_quantity} {p.unit}</strong>
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
                <button
                  onClick={() => onAddToCart(p)}
                  className="flex-1 py-1.5 px-2 bg-orange-500/15 hover:bg-orange-500 text-orange-400 hover:text-white border border-orange-500/30 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.addToBill}</span>
                </button>

                <button
                  onClick={() => {
                    const addQty = prompt(`Add stock quantity? (${p.name_en})`, "10");
                    if (addQty && !isNaN(addQty)) {
                      onUpdateStock(p.id, parseFloat(addQty));
                    }
                  }}
                  title="Quick Stock Restock"
                  className="py-1.5 px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium transition-all"
                >
                  {t.addStockBtn}
                </button>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
