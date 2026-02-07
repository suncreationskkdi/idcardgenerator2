import { useState } from 'react';
import { Upload, FileText, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Template } from '../lib/supabase';

interface BulkUploadProps {
  templates: Template[];
  userId: string;
  onCardsCreated: () => void;
}

export function BulkUpload({ templates, userId, onCardsCreated }: BulkUploadProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [csvData, setCsvData] = useState<any[]>([]);
  const [photos, setPhotos] = useState<{ [key: number]: string }>({});
  const [uploading, setUploading] = useState(false);

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const rows = text.split('\n').filter(row => row.trim());
      const headers = rows[0].split(',').map(h => h.trim());

      const data = rows.slice(1).map((row) => {
        const values = row.split(',').map(v => v.trim());
        const obj: any = {};
        headers.forEach((header, index) => {
          obj[header] = values[index] || '';
        });
        return obj;
      });

      setCsvData(data);
    };
    reader.readAsText(file);
  };

  const handlePhotoUpload = (index: number, url: string) => {
    setPhotos({ ...photos, [index]: url });
  };

  const handleBulkCreate = async () => {
    if (!selectedTemplate || csvData.length === 0) {
      alert('Please select a template and upload CSV data');
      return;
    }

    setUploading(true);

    const cards = csvData.map((data, index) => ({
      template_id: selectedTemplate,
      data,
      photo_url: photos[index] || '',
      user_id: userId,
    }));

    const { error } = await supabase.from('id_cards').insert(cards);

    if (error) {
      alert('Error creating ID cards: ' + error.message);
    } else {
      alert(`Successfully created ${cards.length} ID cards!`);
      setCsvData([]);
      setPhotos({});
      onCardsCreated();
    }

    setUploading(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Bulk Upload</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Template
            </label>
            <select
              value={selectedTemplate}
              onChange={(e) => setSelectedTemplate(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Choose a template</option>
              {templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Upload CSV File
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-500 transition-colors">
              <input
                type="file"
                accept=".csv"
                onChange={handleCSVUpload}
                className="hidden"
                id="csv-upload"
              />
              <label htmlFor="csv-upload" className="cursor-pointer">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600">
                  Click to upload CSV file
                </p>
              </label>
            </div>
          </div>

          {csvData.length > 0 && (
            <div className="border border-gray-200 rounded-lg p-4">
              <h3 className="font-semibold text-gray-700 mb-3">
                Uploaded Data ({csvData.length} records)
              </h3>
              <div className="max-h-96 overflow-auto">
                <div className="space-y-3">
                  {csvData.map((data, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <p className="font-medium text-sm text-gray-800 mb-1">
                            Record #{index + 1}
                          </p>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            {Object.entries(data).map(([key, value]) => (
                              <div key={key}>
                                <span className="text-gray-600">{key}:</span>{' '}
                                <span className="text-gray-800">{value as string}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">Photo URL</label>
                          <input
                            type="text"
                            value={photos[index] || ''}
                            onChange={(e) => handlePhotoUpload(index, e.target.value)}
                            placeholder="Photo URL"
                            className="w-48 px-2 py-1 border border-gray-300 rounded text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {csvData.length > 0 && (
            <button
              onClick={handleBulkCreate}
              disabled={uploading}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              <Plus size={20} />
              {uploading ? 'Creating...' : `Create ${csvData.length} ID Cards`}
            </button>
          )}
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-semibold text-blue-800 mb-2">CSV Format Guide</h4>
        <p className="text-sm text-blue-700 mb-2">
          Your CSV file should have column headers matching the field names you defined in your template.
        </p>
        <code className="block bg-white px-3 py-2 rounded text-xs text-gray-800">
          name,address,phone,email<br />
          John Doe,123 Main St,555-0100,john@example.com<br />
          Jane Smith,456 Oak Ave,555-0200,jane@example.com
        </code>
      </div>
    </div>
  );
}
