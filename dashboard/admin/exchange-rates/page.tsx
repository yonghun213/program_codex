'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';
import { 
  ArrowRightLeft, Plus, RefreshCw, Edit, Trash2, 
  DollarSign, TrendingUp, Globe, Clock, AlertCircle, Check
} from 'lucide-react';
import toast from 'react-hot-toast';

interface ExchangeRate {
  id: string;
  fromCurrency: string;
  toCurrency: string;
  rate: number;
  isFixed: boolean;
  effectiveDate: string;
  expiryDate: string | null;
  source: string | null;
  notes: string | null;
  createdAt: string;
}

const CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'MXN', name: 'Mexican Peso', symbol: '$' },
  { code: 'COP', name: 'Colombian Peso', symbol: '$' },
  { code: 'KRW', name: 'Korean Won', symbol: '₩' },
  { code: 'PEN', name: 'Peruvian Sol', symbol: 'S/' },
  { code: 'CLP', name: 'Chilean Peso', symbol: '$' },
  { code: 'ARS', name: 'Argentine Peso', symbol: '$' },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$' },
];

// 기본 환율 (USD 기준)
const DEFAULT_RATES: Record<string, number> = {
  CAD: 1.36,
  MXN: 17.15,
  COP: 3950,
  KRW: 1320,
  PEN: 3.72,
  CLP: 890,
  ARS: 850,
  BRL: 4.95,
};

export default function ExchangeRatesPage() {
  const { data: session, status } = useSession();
  const [rates, setRates] = useState<ExchangeRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRate, setEditingRate] = useState<ExchangeRate | null>(null);
  const [userInputRate, setUserInputRate] = useState<string>('');
  const [selectedFromCurrency, setSelectedFromCurrency] = useState('USD');
  const [selectedToCurrency, setSelectedToCurrency] = useState('CAD');
  
  // Form state
  const [formData, setFormData] = useState({
    fromCurrency: 'USD',
    toCurrency: 'CAD',
    rate: '',
    isFixed: true,
    notes: ''
  });

  useEffect(() => {
    if (status === 'unauthenticated') redirect('/login');
  }, [status]);

  useEffect(() => {
    fetchRates();
  }, []);

  const fetchRates = async () => {
    try {
      const res = await fetch('/api/exchange-rates?activeOnly=true');
      if (res.ok) {
        const data = await res.json();
        setRates(data);
      }
    } catch (error) {
      console.error('Failed to fetch exchange rates:', error);
      // 기본 환율 데이터 사용
      const defaultRates = Object.entries(DEFAULT_RATES).map(([currency, rate], idx) => ({
        id: `default_${idx}`,
        fromCurrency: 'USD',
        toCurrency: currency,
        rate,
        isFixed: true,
        effectiveDate: new Date().toISOString(),
        expiryDate: null,
        source: 'default',
        notes: 'Default exchange rate',
        createdAt: new Date().toISOString()
      }));
      setRates(defaultRates);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const res = await fetch('/api/exchange-rates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          rate: parseFloat(formData.rate)
        })
      });

      if (res.ok) {
        toast.success('Exchange rate saved successfully');
        fetchRates();
        closeModal();
      } else {
        const error = await res.json();
        toast.error(error.error || 'Failed to save exchange rate');
      }
    } catch (error) {
      toast.error('An error occurred');
    }
  };

  const openNewModal = () => {
    setEditingRate(null);
    setFormData({
      fromCurrency: 'USD',
      toCurrency: 'CAD',
      rate: '',
      isFixed: true,
      notes: ''
    });
    setShowModal(true);
  };

  const openEditModal = (rate: ExchangeRate) => {
    setEditingRate(rate);
    setFormData({
      fromCurrency: rate.fromCurrency,
      toCurrency: rate.toCurrency,
      rate: rate.rate.toString(),
      isFixed: rate.isFixed,
      notes: rate.notes || ''
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingRate(null);
  };

  // 사용자 입력 환율로 변환 계산
  const calculateWithUserRate = (amount: number, fromCurrency: string, toCurrency: string) => {
    const rate = rates.find(r => r.fromCurrency === fromCurrency && r.toCurrency === toCurrency);
    const effectiveRate = userInputRate ? parseFloat(userInputRate) : rate?.rate || DEFAULT_RATES[toCurrency] || 1;
    return amount * effectiveRate;
  };

  // 실시간 환율 가져오기 (API 연동 예시)
  const fetchLiveRates = async () => {
    toast.loading('Fetching live rates...', { id: 'live-rates' });
    try {
      // 실제 구현에서는 환율 API (예: exchangerate-api.com, fixer.io 등) 사용
      // 현재는 시뮬레이션
      await new Promise(resolve => setTimeout(resolve, 1000));
      toast.success('Live rates updated (simulated)', { id: 'live-rates' });
    } catch (error) {
      toast.error('Failed to fetch live rates', { id: 'live-rates' });
    }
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
            <ArrowRightLeft className="w-7 h-7 text-orange-500" />
            Exchange Rate Management
          </h1>
          <p className="text-gray-500 mt-1">환율 관리 - 국가별 기준 환율 설정</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={fetchLiveRates}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
          >
            <RefreshCw className="w-5 h-5" />
            Fetch Live Rates
          </button>
          <button
            onClick={openNewModal}
            className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add Rate
          </button>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium text-blue-900">환율 기준 안내</h3>
            <p className="text-sm text-blue-700 mt-1">
              아래 환율은 각 국가별 고정 환율입니다. 실제 환율과 차이가 있을 수 있으며, 
              필요시 직접 환율을 입력하거나 실시간 환율을 가져올 수 있습니다.
            </p>
          </div>
        </div>
      </div>

      {/* User Input Rate Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-green-600" />
          Quick Conversion (사용자 입력 환율)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">From</label>
            <select
              value={selectedFromCurrency}
              onChange={(e) => setSelectedFromCurrency(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
            >
              {CURRENCIES.map(c => (
                <option key={c.code} value={c.code}>{c.code} - {c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">To</label>
            <select
              value={selectedToCurrency}
              onChange={(e) => setSelectedToCurrency(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg"
            >
              {CURRENCIES.map(c => (
                <option key={c.code} value={c.code}>{c.code} - {c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Custom Rate (Optional)</label>
            <input
              type="number"
              value={userInputRate}
              onChange={(e) => setUserInputRate(e.target.value)}
              placeholder="Enter custom rate..."
              className="w-full px-3 py-2 border rounded-lg"
              step="0.0001"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Result</label>
            <div className="px-3 py-2 bg-gray-100 rounded-lg text-lg font-medium">
              1 {selectedFromCurrency} = {calculateWithUserRate(1, selectedFromCurrency, selectedToCurrency).toFixed(4)} {selectedToCurrency}
            </div>
          </div>
        </div>
      </div>

      {/* Exchange Rates Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Globe className="w-5 h-5 text-blue-600" />
            Current Exchange Rates (기준: USD)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Currency</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rate (1 USD =)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Source</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Last Updated</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {rates.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    <ArrowRightLeft className="w-12 h-12 mx-auto text-gray-300 mb-4" />
                    <p>No exchange rates configured</p>
                    <p className="text-sm mt-2">Click "Add Rate" to add your first exchange rate</p>
                  </td>
                </tr>
              ) : (
                rates.map(rate => {
                  const currency = CURRENCIES.find(c => c.code === rate.toCurrency);
                  return (
                    <tr key={rate.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-900">{rate.toCurrency}</span>
                          <span className="text-sm text-gray-500">({currency?.name})</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-lg font-semibold text-gray-900">
                          {currency?.symbol}{rate.rate.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                          rate.isFixed 
                            ? 'bg-blue-100 text-blue-800' 
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {rate.isFixed ? 'Fixed' : 'Variable'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {rate.source || 'Manual'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(rate.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openEditModal(rate)}
                            className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="px-6 py-4 border-b flex justify-between items-center">
              <h2 className="text-xl font-bold">
                {editingRate ? 'Edit Exchange Rate' : 'Add Exchange Rate'}
              </h2>
              <button onClick={closeModal} className="text-gray-500 hover:text-gray-700">✕</button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">From Currency</label>
                  <select
                    value={formData.fromCurrency}
                    onChange={(e) => setFormData({ ...formData, fromCurrency: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    {CURRENCIES.map(c => (
                      <option key={c.code} value={c.code}>{c.code}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">To Currency</label>
                  <select
                    value={formData.toCurrency}
                    onChange={(e) => setFormData({ ...formData, toCurrency: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    {CURRENCIES.map(c => (
                      <option key={c.code} value={c.code}>{c.code}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Exchange Rate *</label>
                <input
                  type="number"
                  required
                  value={formData.rate}
                  onChange={(e) => setFormData({ ...formData, rate: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  step="0.0001"
                  placeholder="Enter exchange rate"
                />
              </div>

              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isFixed}
                    onChange={(e) => setFormData({ ...formData, isFixed: e.target.checked })}
                    className="w-4 h-4 text-orange-500 border-gray-300 rounded"
                  />
                  <span className="text-sm text-gray-700">Fixed Rate (고정 환율)</span>
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  rows={2}
                  placeholder="Optional notes..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600"
                >
                  {editingRate ? 'Update' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
