'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';
import { 
  Package, Plus, Search, Filter, Download, Upload, RefreshCw, 
  Calendar, ChevronDown, ChevronUp, AlertTriangle, CheckCircle,
  ArrowRightLeft, FileSpreadsheet, TrendingUp, TrendingDown
} from 'lucide-react';

interface Store {
  id: string;
  tempName: string | null;
  officialName: string | null;
  country: string;
}

interface IngredientMaster {
  id: string;
  category: string;
  koreanName: string;
  englishName: string;
  unit: string;
}

interface InventoryItem {
  id: string;
  storeId: string;
  ingredientId: string;
  periodStart: string;
  periodEnd: string;
  periodWeek: number | null;
  beginningQty: number;
  receivedQty: number;
  theoreticalUsage: number;
  actualUsage: number;
  endingQty: number;
  variance: number;
  variancePercent: number;
  unit: string;
  status: string;
  ingredient?: IngredientMaster;
}

interface ReceivingItem {
  id: string;
  storeId: string;
  ingredientId: string;
  quantity: number;
  unit: string;
  receivedDate: string;
  invoiceNumber: string | null;
  status: string;
  ingredient?: IngredientMaster;
}

const STATUS_COLORS: Record<string, string> = {
  DRAFT: 'bg-gray-100 text-gray-800',
  IN_PROGRESS: 'bg-blue-100 text-blue-800',
  CONFIRMED: 'bg-green-100 text-green-800',
  CLOSED: 'bg-purple-100 text-purple-800',
  PENDING: 'bg-yellow-100 text-yellow-800',
  CANCELLED: 'bg-red-100 text-red-800'
};

export default function InventoryPage() {
  const { data: session, status } = useSession();
  const [activeTab, setActiveTab] = useState<'inventory' | 'receiving' | 'count' | 'analysis'>('inventory');
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStoreId, setSelectedStoreId] = useState<string>('');
  const [ingredients, setIngredients] = useState<IngredientMaster[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [receivingItems, setReceivingItems] = useState<ReceivingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [periodFilter, setPeriodFilter] = useState<'current' | 'previous' | 'all'>('current');
  
  // Sorting
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Modals
  const [showReceivingModal, setShowReceivingModal] = useState(false);
  const [showCountModal, setShowCountModal] = useState(false);
  const [showCarryoverModal, setShowCarryoverModal] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') redirect('/login');
  }, [status]);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (selectedStoreId) {
      fetchInventoryData();
    }
  }, [selectedStoreId, periodFilter]);

  const fetchInitialData = async () => {
    try {
      const [storesRes, ingredientsRes] = await Promise.all([
        fetch('/api/stores'),
        fetch('/api/ingredients')
      ]);

      if (storesRes.ok) {
        const data = await storesRes.json();
        setStores(data.stores || data);
        if (data.stores?.length > 0 || data.length > 0) {
          const firstStore = data.stores?.[0] || data[0];
          setSelectedStoreId(firstStore.id);
        }
      }

      if (ingredientsRes.ok) {
        setIngredients(await ingredientsRes.json());
      }
    } catch (error) {
      console.error('Failed to fetch initial data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchInventoryData = async () => {
    if (!selectedStoreId) return;
    
    try {
      const [inventoryRes, receivingRes] = await Promise.all([
        fetch(`/api/inventory?storeId=${selectedStoreId}&period=${periodFilter}`),
        fetch(`/api/inventory/receiving?storeId=${selectedStoreId}`)
      ]);

      if (inventoryRes.ok) {
        setInventoryItems(await inventoryRes.json());
      }

      if (receivingRes.ok) {
        setReceivingItems(await receivingRes.json());
      }
    } catch (error) {
      console.error('Failed to fetch inventory data:', error);
    }
  };

  // Get unique categories
  const categories = useMemo(() => {
    const cats = new Set(ingredients.map(i => i.category));
    return Array.from(cats).sort();
  }, [ingredients]);

  // Filter inventory items
  const filteredInventory = useMemo(() => {
    let items = [...inventoryItems];

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      items = items.filter(item => 
        item.ingredient?.koreanName?.toLowerCase().includes(search) ||
        item.ingredient?.englishName?.toLowerCase().includes(search)
      );
    }

    if (categoryFilter !== 'all') {
      items = items.filter(item => item.ingredient?.category === categoryFilter);
    }

    if (sortField) {
      items.sort((a, b) => {
        let aVal = (a as any)[sortField] ?? 0;
        let bVal = (b as any)[sortField] ?? 0;
        if (typeof aVal === 'string') {
          return sortDirection === 'asc' 
            ? aVal.localeCompare(bVal) 
            : bVal.localeCompare(aVal);
        }
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      });
    }

    return items;
  }, [inventoryItems, searchTerm, categoryFilter, sortField, sortDirection]);

  // Calculate summary stats
  const stats = useMemo(() => {
    const totalVariance = filteredInventory.reduce((sum, item) => sum + Math.abs(item.variance), 0);
    const itemsWithHighVariance = filteredInventory.filter(item => Math.abs(item.variancePercent) > 5).length;
    const pendingReceiving = receivingItems.filter(r => r.status === 'PENDING').length;
    
    return {
      totalItems: filteredInventory.length,
      totalVariance,
      itemsWithHighVariance,
      pendingReceiving
    };
  }, [filteredInventory, receivingItems]);

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const SortIcon = ({ field }: { field: string }) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' 
      ? <ChevronUp className="w-4 h-4 inline ml-1" />
      : <ChevronDown className="w-4 h-4 inline ml-1" />;
  };

  if (loading || status === 'loading') {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto"></div>
          <p className="mt-4 text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Package className="w-7 h-7 text-orange-500" />
            Inventory Management
          </h1>
          <p className="text-gray-500 mt-1">재고 관리 및 분석</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Store Selector */}
          <select
            value={selectedStoreId}
            onChange={(e) => setSelectedStoreId(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
          >
            <option value="">Select Store...</option>
            {stores.map(store => (
              <option key={store.id} value={store.id}>
                {store.officialName || store.tempName} ({store.country})
              </option>
            ))}
          </select>

          <button
            onClick={() => setShowReceivingModal(true)}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            New Receiving
          </button>

          <button
            onClick={() => setShowCountModal(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <FileSpreadsheet className="w-5 h-5" />
            Count Entry
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Items</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalItems}</p>
            </div>
            <Package className="w-10 h-10 text-orange-500 opacity-50" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Variance</p>
              <p className="text-2xl font-bold text-red-600">{stats.totalVariance.toFixed(2)}</p>
            </div>
            <TrendingDown className="w-10 h-10 text-red-500 opacity-50" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">High Variance Items</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.itemsWithHighVariance}</p>
            </div>
            <AlertTriangle className="w-10 h-10 text-yellow-500 opacity-50" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Pending Receiving</p>
              <p className="text-2xl font-bold text-blue-600">{stats.pendingReceiving}</p>
            </div>
            <ArrowRightLeft className="w-10 h-10 text-blue-500 opacity-50" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'inventory', label: 'Inventory', icon: Package },
            { id: 'receiving', label: 'Receiving', icon: ArrowRightLeft },
            { id: 'count', label: 'Count History', icon: FileSpreadsheet },
            { id: 'analysis', label: 'Analysis', icon: TrendingUp }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'border-orange-500 text-orange-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="w-5 h-5 absolute left-3 top-2.5 text-gray-400" />
              <input
                type="text"
                placeholder="Search ingredients..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg"
              />
            </div>
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 border rounded-lg"
          >
            <option value="all">All Categories</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value as any)}
            className="px-3 py-2 border rounded-lg"
          >
            <option value="current">Current Period</option>
            <option value="previous">Previous Period</option>
            <option value="all">All Periods</option>
          </select>

          <button
            onClick={fetchInventoryData}
            className="px-3 py-2 text-gray-600 hover:text-gray-800 border rounded-lg flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>

          <button
            className="px-3 py-2 text-gray-600 hover:text-gray-800 border rounded-lg flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>

      {/* Content based on active tab */}
      {activeTab === 'inventory' && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th onClick={() => handleSort('category')} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100">
                    Category <SortIcon field="category" />
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ingredient
                  </th>
                  <th onClick={() => handleSort('beginningQty')} className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100">
                    Beginning <SortIcon field="beginningQty" />
                  </th>
                  <th onClick={() => handleSort('receivedQty')} className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100">
                    Received <SortIcon field="receivedQty" />
                  </th>
                  <th onClick={() => handleSort('theoreticalUsage')} className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100">
                    Theory Usage <SortIcon field="theoreticalUsage" />
                  </th>
                  <th onClick={() => handleSort('actualUsage')} className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100">
                    Actual Usage <SortIcon field="actualUsage" />
                  </th>
                  <th onClick={() => handleSort('endingQty')} className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100">
                    Ending <SortIcon field="endingQty" />
                  </th>
                  <th onClick={() => handleSort('variance')} className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100">
                    Variance <SortIcon field="variance" />
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredInventory.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-6 py-12 text-center text-gray-500">
                      <Package className="w-12 h-12 mx-auto text-gray-300 mb-4" />
                      <p>No inventory data found</p>
                      <p className="text-sm mt-2">Start by adding receiving records or importing data</p>
                    </td>
                  </tr>
                ) : (
                  filteredInventory.map(item => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {item.ingredient?.category}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-gray-900">
                          {item.ingredient?.englishName}
                        </div>
                        <div className="text-xs text-gray-500">
                          {item.ingredient?.koreanName}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-gray-700">
                        {item.beginningQty.toFixed(2)} {item.unit}
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-green-600">
                        +{item.receivedQty.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-gray-700">
                        {item.theoreticalUsage.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-gray-700">
                        {item.actualUsage.toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-right text-sm text-gray-700">
                        {item.endingQty.toFixed(2)}
                      </td>
                      <td className={`px-4 py-3 text-right text-sm font-medium ${
                        item.variance < 0 ? 'text-red-600' : item.variance > 0 ? 'text-green-600' : 'text-gray-600'
                      }`}>
                        {item.variance > 0 ? '+' : ''}{item.variance.toFixed(2)}
                        <span className="text-xs ml-1">({item.variancePercent.toFixed(1)}%)</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[item.status] || 'bg-gray-100'}`}>
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 bg-gray-50 border-t flex justify-between items-center">
            <span className="text-sm text-gray-500">{filteredInventory.length} items</span>
          </div>
        </div>
      )}

      {activeTab === 'receiving' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Recent Receiving Records</h3>
          {receivingItems.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <ArrowRightLeft className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <p>No receiving records found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {receivingItems.map(item => (
                <div key={item.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">{item.ingredient?.englishName}</p>
                    <p className="text-sm text-gray-500">
                      {new Date(item.receivedDate).toLocaleDateString()} • {item.quantity} {item.unit}
                    </p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[item.status]}`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'analysis' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Variance Analysis</h3>
          <p className="text-gray-500">Detailed variance analysis and reports will be displayed here.</p>
          <div className="mt-6 p-8 border-2 border-dashed border-gray-200 rounded-lg text-center">
            <TrendingUp className="w-12 h-12 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">Analysis module coming soon</p>
          </div>
        </div>
      )}

      {/* Receiving Modal */}
      {showReceivingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
              <h2 className="text-xl font-bold">New Receiving Entry</h2>
              <button onClick={() => setShowReceivingModal(false)} className="text-gray-500 hover:text-gray-700">
                ✕
              </button>
            </div>
            <div className="p-6">
              <p className="text-gray-500 mb-4">Add new inventory receiving record</p>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ingredient</label>
                  <select className="w-full px-3 py-2 border rounded-lg">
                    <option value="">Select ingredient...</option>
                    {ingredients.map(ing => (
                      <option key={ing.id} value={ing.id}>{ing.englishName} ({ing.koreanName})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                    <input type="number" className="w-full px-3 py-2 border rounded-lg" placeholder="0" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                    <select className="w-full px-3 py-2 border rounded-lg">
                      <option value="g">g</option>
                      <option value="kg">kg</option>
                      <option value="ml">ml</option>
                      <option value="L">L</option>
                      <option value="ea">ea</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Received Date</label>
                  <input type="date" className="w-full px-3 py-2 border rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Number (Optional)</label>
                  <input type="text" className="w-full px-3 py-2 border rounded-lg" placeholder="INV-0001" />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowReceivingModal(false)}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600">
                  Save as Draft
                </button>
                <button className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                  Save & Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
