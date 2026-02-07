import { useState, useRef } from 'react';
import { Plus, Trash2, Save, Upload, Move } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { FieldConfig, PhotoConfig } from '../lib/supabase';

interface TemplateBuilderProps {
  onTemplateCreated: () => void;
  userId: string;
}

type DragItem =
  | { type: 'field'; id: string }
  | { type: 'photo' }
  | null;

export function TemplateBuilder({ onTemplateCreated, userId }: TemplateBuilderProps) {
  const [templateName, setTemplateName] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState('');
  const [fields, setFields] = useState<FieldConfig[]>([]);
  const [photoConfig, setPhotoConfig] = useState<PhotoConfig>({
    x: 50,
    y: 50,
    width: 150,
    height: 150,
    borderRadius: 10,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [draggedItem, setDraggedItem] = useState<DragItem>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);
  const [selectedField, setSelectedField] = useState<string | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        setImagePreview(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const addField = () => {
    const newField: FieldConfig = {
      id: Date.now().toString(),
      name: `field_${fields.length + 1}`,
      label: 'New Field',
      x: 50,
      y: 50 + fields.length * 40,
      fontSize: 16,
      color: '#000000',
      fontWeight: 'normal',
    };
    setFields([...fields, newField]);
  };

  const updateField = (id: string, updates: Partial<FieldConfig>) => {
    setFields(fields.map(f => f.id === id ? { ...f, ...updates } : f));
  };

  const removeField = (id: string) => {
    setFields(fields.filter(f => f.id !== id));
    if (selectedField === id) setSelectedField(null);
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>, itemType: string, itemId?: string) => {
    if (!canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (itemType === 'photo') {
      setDraggedItem({ type: 'photo' });
      setDragOffset({
        x: x - photoConfig.x,
        y: y - photoConfig.y,
      });
    } else if (itemType === 'field' && itemId) {
      setDraggedItem({ type: 'field', id: itemId });
      const field = fields.find(f => f.id === itemId);
      if (field) {
        setDragOffset({
          x: x - field.x,
          y: y - field.y,
        });
      }
      setSelectedField(itemId);
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!draggedItem || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left - dragOffset.x, rect.width - 50));
    const y = Math.max(0, Math.min(e.clientY - rect.top - dragOffset.y, rect.height - 50));

    if (draggedItem.type === 'photo') {
      setPhotoConfig({ ...photoConfig, x: Math.round(x), y: Math.round(y) });
    } else if (draggedItem.type === 'field') {
      updateField(draggedItem.id, { x: Math.round(x), y: Math.round(y) });
    }
  };

  const handleCanvasMouseUp = () => {
    setDraggedItem(null);
  };

  const saveTemplate = async () => {
    if (!templateName || !imageFile) {
      alert('Please provide template name and upload an image');
      return;
    }

    setSaving(true);
    setUploading(true);

    try {
      const fileName = `templates/${userId}/${Date.now()}-${imageFile.name}`;
      const { error: uploadError, data } = await supabase.storage
        .from('templates')
        .upload(fileName, imageFile);

      if (uploadError) {
        if (uploadError.message?.includes('Bucket not found')) {
          throw new Error(
            'Template storage bucket not found. Please create a "templates" bucket in your Supabase storage settings.'
          );
        }
        throw uploadError;
      }

      const { data: urlData } = supabase.storage
        .from('templates')
        .getPublicUrl(fileName);

      const { error: insertError } = await supabase.from('templates').insert({
        name: templateName,
        image_url: urlData.publicUrl,
        fields_config: fields,
        photo_config: photoConfig,
        user_id: userId,
      });

      if (insertError) {
        throw insertError;
      }

      alert('Template saved successfully!');
      setTemplateName('');
      setImageFile(null);
      setImagePreview('');
      setFields([]);
      setSelectedField(null);
      onTemplateCreated();
    } catch (error: any) {
      alert('Error saving template: ' + error.message);
    } finally {
      setSaving(false);
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Create Template</h2>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Template Name
              </label>
              <input
                type="text"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Employee ID Card"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Template Image
              </label>
              <div className="relative">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="image-upload"
                />
                <label
                  htmlFor="image-upload"
                  className="flex items-center justify-center gap-2 w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors"
                >
                  <Upload size={18} />
                  <span className="text-sm font-medium text-gray-700">
                    {imageFile ? imageFile.name : 'Upload Template Image'}
                  </span>
                </label>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="font-semibold text-gray-700 mb-3">Photo Area</h3>
              <div className="space-y-2 text-sm">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">X Position: {photoConfig.x}px</label>
                  <input
                    type="range"
                    min="0"
                    max="500"
                    value={photoConfig.x}
                    onChange={(e) => setPhotoConfig({ ...photoConfig, x: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Y Position: {photoConfig.y}px</label>
                  <input
                    type="range"
                    min="0"
                    max="500"
                    value={photoConfig.y}
                    onChange={(e) => setPhotoConfig({ ...photoConfig, y: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Width: {photoConfig.width}px</label>
                  <input
                    type="range"
                    min="50"
                    max="300"
                    value={photoConfig.width}
                    onChange={(e) => setPhotoConfig({ ...photoConfig, width: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Height: {photoConfig.height}px</label>
                  <input
                    type="range"
                    min="50"
                    max="300"
                    value={photoConfig.height}
                    onChange={(e) => setPhotoConfig({ ...photoConfig, height: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-semibold text-gray-700 text-sm">Fields</h3>
                <button
                  onClick={addField}
                  className="flex items-center gap-2 px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-xs"
                >
                  <Plus size={14} />
                  Add
                </button>
              </div>

              <div className="space-y-2 max-h-96 overflow-y-auto">
                {fields.map((field) => (
                  <div
                    key={field.id}
                    onClick={() => setSelectedField(field.id)}
                    className={`border rounded-lg p-2 cursor-pointer transition-colors ${
                      selectedField === field.id
                        ? 'bg-blue-50 border-blue-400'
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) => updateField(field.id, { label: e.target.value })}
                        placeholder="Label"
                        className="flex-1 px-2 py-1 border border-gray-300 rounded text-xs"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeField(field.id);
                        }}
                        className="text-red-600 hover:bg-red-50 p-1 rounded"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={field.name}
                      onChange={(e) => updateField(field.id, { name: e.target.value })}
                      placeholder="field_name"
                      className="w-full px-2 py-1 border border-gray-300 rounded text-xs mb-1"
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div className="grid grid-cols-2 gap-1 text-xs">
                      <div>
                        <label className="block text-gray-600 mb-1">Size: {field.fontSize}</label>
                        <input
                          type="range"
                          min="8"
                          max="48"
                          value={field.fontSize}
                          onChange={(e) => updateField(field.id, { fontSize: Number(e.target.value) })}
                          className="w-full"
                          onClick={(e) => e.stopPropagation()}
                        />
                      </div>
                      <div>
                        <label className="block text-gray-600 mb-1">Color</label>
                        <input
                          type="color"
                          value={field.color}
                          onChange={(e) => updateField(field.id, { color: e.target.value })}
                          className="w-full h-6 border border-gray-300 rounded cursor-pointer"
                          onClick={(e) => e.stopPropagation()}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={saveTemplate}
              disabled={saving || uploading}
              className="w-full flex items-center justify-center gap-2 bg-green-600 text-white py-2 rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50 text-sm"
            >
              <Save size={18} />
              {uploading ? 'Uploading...' : saving ? 'Saving...' : 'Save Template'}
            </button>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-gray-50 rounded-lg border-2 border-gray-200 overflow-hidden">
              {imagePreview ? (
                <div
                  ref={canvasRef}
                  className="relative w-full bg-white cursor-move select-none"
                  style={{ aspectRatio: '16/10' }}
                  onMouseMove={handleCanvasMouseMove}
                  onMouseUp={handleCanvasMouseUp}
                  onMouseLeave={handleCanvasMouseUp}
                >
                  <img
                    src={imagePreview}
                    alt="Template"
                    className="w-full h-full object-contain"
                    draggable={false}
                  />

                  <div
                    onMouseDown={(e) => handleCanvasMouseDown(e, 'photo')}
                    className="absolute border-4 border-dashed border-yellow-400 bg-yellow-100 bg-opacity-20 transition-all cursor-grab active:cursor-grabbing"
                    style={{
                      left: `${(photoConfig.x / 500) * 100}%`,
                      top: `${(photoConfig.y / 500) * 100}%`,
                      width: `${(photoConfig.width / 500) * 100}%`,
                      height: `${(photoConfig.height / 500) * 100}%`,
                      borderRadius: `${photoConfig.borderRadius}px`,
                    }}
                  >
                    <div className="absolute -top-6 left-0 bg-yellow-500 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                      Photo Area
                    </div>
                  </div>

                  {fields.map((field) => (
                    <div
                      key={field.id}
                      onMouseDown={(e) => handleCanvasMouseDown(e, 'field', field.id)}
                      className={`absolute px-2 py-1 transition-all cursor-grab active:cursor-grabbing border-2 ${
                        selectedField === field.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-transparent hover:border-blue-300'
                      }`}
                      style={{
                        left: `${(field.x / 500) * 100}%`,
                        top: `${(field.y / 500) * 100}%`,
                        color: field.color,
                        fontSize: `${Math.max(8, (field.fontSize / 16) * 12)}px`,
                        fontWeight: field.fontWeight as any,
                      }}
                    >
                      <Move size={12} className="inline mr-1" />
                      <span className="line-clamp-1">{field.label}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="w-full h-96 flex items-center justify-center text-gray-400">
                  <p className="text-center">
                    <p className="text-lg font-semibold mb-2">Upload a template image to begin</p>
                    <p className="text-sm">You can then drag fields and photo area directly on the preview</p>
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
