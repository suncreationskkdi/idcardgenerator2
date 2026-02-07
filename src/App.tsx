import { useState, useEffect } from 'react';
import { CreditCard, LogOut, FileText, Upload, List } from 'lucide-react';
import { useAuth } from './hooks/useAuth';
import { Auth } from './components/Auth';
import { TemplateBuilder } from './components/TemplateBuilder';
import { BulkUpload } from './components/BulkUpload';
import { IDCardsList } from './components/IDCardsList';
import { supabase } from './lib/supabase';
import type { Template } from './lib/supabase';

type Tab = 'templates' | 'upload' | 'cards';

function App() {
  const { user, loading, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('templates');
  const [templates, setTemplates] = useState<Template[]>([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    if (user) {
      loadTemplates();
    }
  }, [user]);

  const loadTemplates = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('templates')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (data) {
      setTemplates(data);
    }
  };

  const handleTemplateCreated = () => {
    loadTemplates();
  };

  const handleCardsCreated = () => {
    setRefreshTrigger(prev => prev + 1);
    setActiveTab('cards');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-slate-100">
      <nav className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <CreditCard className="w-8 h-8 text-blue-600" />
              <h1 className="text-xl font-bold text-gray-800">ID Card Generator</h1>
            </div>
            <button
              onClick={() => signOut()}
              className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <LogOut size={18} />
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex gap-2 bg-white rounded-lg p-2 shadow-md">
          <button
            onClick={() => setActiveTab('templates')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-colors ${
              activeTab === 'templates'
                ? 'bg-blue-600 text-white'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <FileText size={20} />
            Templates
          </button>
          <button
            onClick={() => setActiveTab('upload')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-colors ${
              activeTab === 'upload'
                ? 'bg-blue-600 text-white'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Upload size={20} />
            Bulk Upload
          </button>
          <button
            onClick={() => setActiveTab('cards')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-colors ${
              activeTab === 'cards'
                ? 'bg-blue-600 text-white'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <List size={20} />
            ID Cards
          </button>
        </div>

        {activeTab === 'templates' && (
          <TemplateBuilder onTemplateCreated={handleTemplateCreated} userId={user.id} />
        )}
        {activeTab === 'upload' && (
          <BulkUpload templates={templates} userId={user.id} onCardsCreated={handleCardsCreated} />
        )}
        {activeTab === 'cards' && (
          <IDCardsList userId={user.id} refreshTrigger={refreshTrigger} />
        )}
      </div>
    </div>
  );
}

export default App;
