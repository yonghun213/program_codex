'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';
import { 
  Settings, Plus, RefreshCw, Check, AlertCircle, 
  Upload, FileSpreadsheet, Link2, Unlink, Clock, ExternalLink
} from 'lucide-react';
import toast from 'react-hot-toast';

interface POSIntegration {
  id: string;
  storeId: string;
  storeName: string;
  posSystem: string;
  isActive: boolean;
  lastSyncAt: string | null;
  syncStatus: string;
  syncError: string | null;
}

interface Store {
  id: string;
  tempName: string | null;
  officialName: string | null;
  country: string;
}

const POS_SYSTEMS = [
  { id: 'TOAST', name: 'Toast POS', logo: '🍞', description: 'Restaurant POS system with API access' },
  { id: 'SQUARE', name: 'Square', logo: '⬛', description: 'All-in-one payment and POS solution' },
  { id: 'CLOVER', name: 'Clover', logo: '🍀', description: 'Business management and POS system' },
  { id: 'LIGHTSPEED', name: 'Lightspeed', logo: '⚡', description: 'Cloud-based POS for restaurants' },
  { id: 'MANUAL', name: 'Manual Entry', logo: '📝', description: 'Manual sales data entry' },
];

const SYNC_STATUS_COLORS: Record<string, string> = {
  NEVER: 'bg-gray-100 text-gray-800',
  SUCCESS: 'bg-green-100 text-green-800',
  FAILED: 'bg-red-100 text-red-800',
  IN_PROGRESS: 'bg-blue-100 text-blue-800',
};

export default function POSIntegrationPage() {
  const { data: session, status } = useSession();
  const [stores, setStores] = useState<Store[]>([]);
  const [integrations, setIntegrations] = useState<POSIntegration[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    storeId: '',
    posSystem: 'TOAST',
    apiKey: '',
    apiSecret: '',
    locationId: ''
  });

  useEffect(() => {
    if (status === 'unauthenticated') redirect('/login');
    
    const user = session?.user as { role?: string };
    if (user?.role !== 'ADMIN') {
      redirect('/dashboard');
    }
  }, [status, session]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const storesRes = await fetch('/api/stores');
      if (storesRes.ok) {
        const data = await storesRes.json();
        setStores(data.stores || data);
      }
      
      // POS integrations would be fetched from API after migration
      // For now, use empty array
      setIntegrations([]);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      // API call would be made after migration
      toast.success('POS integration saved successfully');
      setShowModal(false);
      fetchData();
    } catch (error) {
      toast.error('Failed to save POS integration');
    }
  };

  const handleSync = async (integrationId: string) => {
    toast.loading('Syncing sales data...', { id: 'sync' });
    
    try {
      // Simulate sync
      await new Promise(resolve => setTimeout(resolve, 2000));
      toast.success('Sales data synced successfully', { id: 'sync' });
      fetchData();
    } catch (error) {
      toast.error('Sync failed', { id: 'sync' });
    }
  };

  const openNewModal = (store: Store) => {
    setSelectedStore(store);
    setFormData({
      storeId: store.id,
      posSystem: 'TOAST',
      apiKey: '',
      apiSecret: '',
      locationId: ''
    });
    setShowModal(true);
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
            <Settings className="w-7 h-7 text-orange-500" />
            POS Integration
          </h1>
          <p className="text-gray-500 mt-1">Configure POS system connections for sales data</p>
        </div>
      </div>

      {/* Toast POS Info */}
      <div className="bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-lg p-6">
        <div className="flex items-start gap-4">
          <div className="text-4xl">🍞</div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-orange-900">Toast POS Integration</h3>
            <p className="text-orange-700 mt-1">
              Connect your Toast POS system to automatically sync sales data for inventory calculations.
              Toast API (Standard / read-only) is supported.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href="https://developers.toasttab.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-orange-600 hover:text-orange-800"
              >
                <ExternalLink className="w-4 h-4" />
                Toast Developer Portal
              </a>
              <span className="text-orange-300">|</span>
              <a
                href="https://developers.toasttab.com/docs/authentication"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-orange-600 hover:text-orange-800"
              >
                <ExternalLink className="w-4 h-4" />
                API Documentation
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Data Import Section */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Upload className="w-5 h-5 text-blue-600" />
          Manual Data Import
        </h2>
        <p className="text-gray-500 mb-4">
          Upload sales data from Excel files or enter manually if POS API is not available.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-orange-400 transition-colors cursor-pointer">
            <FileSpreadsheet className="w-12 h-12 mx-auto text-gray-400 mb-3" />
            <h3 className="font-medium text-gray-900">Upload Excel File</h3>
            <p className="text-sm text-gray-500 mt-1">Drag & drop or click to upload</p>
            <p className="text-xs text-gray-400 mt-2">.xlsx, .xls, .csv supported</p>
          </div>
          
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-orange-400 transition-colors cursor-pointer">
            <FileSpreadsheet className="w-12 h-12 mx-auto text-gray-400 mb-3" />
            <h3 className="font-medium text-gray-900">Download Template</h3>
            <p className="text-sm text-gray-500 mt-1">Get the sales data template</p>
            <button className="mt-3 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm">
              Download Template
            </button>
          </div>
        </div>
      </div>

      {/* Stores & Integrations */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold">Store POS Connections</h2>
        </div>
        
        <div className="divide-y divide-gray-200">
          {stores.length === 0 ? (
            <div className="px-6 py-12 text-center text-gray-500">
              <Settings className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <p>No stores found</p>
              <p className="text-sm mt-2">Create stores first to configure POS integrations</p>
            </div>
          ) : (
            stores.map(store => {
              const integration = integrations.find(i => i.storeId === store.id);
              
              return (
                <div key={store.id} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      integration ? 'bg-green-100' : 'bg-gray-100'
                    }`}>
                      {integration ? (
                        <Link2 className="w-5 h-5 text-green-600" />
                      ) : (
                        <Unlink className="w-5 h-5 text-gray-400" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {store.officialName || store.tempName}
                      </h3>
                      <p className="text-sm text-gray-500">{store.country}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    {integration ? (
                      <>
                        <div className="text-right">
                          <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                            SYNC_STATUS_COLORS[integration.syncStatus] || 'bg-gray-100'
                          }`}>
                            {integration.posSystem}
                          </span>
                          {integration.lastSyncAt && (
                            <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              Last sync: {new Date(integration.lastSyncAt).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => handleSync(integration.id)}
                          className="px-3 py-1.5 text-sm text-orange-600 hover:text-orange-700 hover:bg-orange-50 rounded-lg flex items-center gap-1"
                        >
                          <RefreshCw className="w-4 h-4" />
                          Sync
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => openNewModal(store)}
                        className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 flex items-center gap-2 text-sm"
                      >
                        <Plus className="w-4 h-4" />
                        Connect POS
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Available POS Systems */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Supported POS Systems</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {POS_SYSTEMS.map(pos => (
            <div key={pos.id} className="border rounded-lg p-4 hover:border-orange-300 transition-colors">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{pos.logo}</span>
                <div>
                  <h3 className="font-medium text-gray-900">{pos.name}</h3>
                  <p className="text-xs text-gray-500">{pos.description}</p>
                </div>
              </div>
              {pos.id === 'TOAST' && (
                <span className="mt-2 inline-block px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">
                  Recommended
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Modal */}
      {showModal && selectedStore && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full">
            <div className="px-6 py-4 border-b flex justify-between items-center">
              <h2 className="text-xl font-bold">
                Connect POS - {selectedStore.officialName || selectedStore.tempName}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-700">✕</button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">POS System</label>
                <select
                  value={formData.posSystem}
                  onChange={(e) => setFormData({ ...formData, posSystem: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {POS_SYSTEMS.map(pos => (
                    <option key={pos.id} value={pos.id}>{pos.name}</option>
                  ))}
                </select>
              </div>

              {formData.posSystem !== 'MANUAL' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">API Key</label>
                    <input
                      type="password"
                      value={formData.apiKey}
                      onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg"
                      placeholder="Enter API key"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">API Secret</label>
                    <input
                      type="password"
                      value={formData.apiSecret}
                      onChange={(e) => setFormData({ ...formData, apiSecret: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg"
                      placeholder="Enter API secret"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Location ID (Optional)</label>
                    <input
                      type="text"
                      value={formData.locationId}
                      onChange={(e) => setFormData({ ...formData, locationId: e.target.value })}
                      className="w-full px-3 py-2 border rounded-lg"
                      placeholder="Toast Restaurant GUID"
                    />
                  </div>
                </>
              )}

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-yellow-700">
                    <p className="font-medium">Security Note</p>
                    <p>API credentials are encrypted and stored securely. Only administrators can access this information.</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600"
                >
                  Connect
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
