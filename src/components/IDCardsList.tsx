import { useState, useEffect } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { IDCardPreview } from './IDCardPreview';
import type { Template, IDCard } from '../lib/supabase';

interface IDCardsListProps {
  userId: string;
  refreshTrigger: number;
}

export function IDCardsList({ userId, refreshTrigger }: IDCardsListProps) {
  const [cards, setCards] = useState<IDCard[]>([]);
  const [templates, setTemplates] = useState<{ [key: string]: Template }>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCards();
  }, [userId, refreshTrigger]);

  const loadCards = async () => {
    setLoading(true);

    const { data: cardsData } = await supabase
      .from('id_cards')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (cardsData) {
      setCards(cardsData);

      const templateIds = [...new Set(cardsData.map(c => c.template_id))];
      const { data: templatesData } = await supabase
        .from('templates')
        .select('*')
        .in('id', templateIds);

      if (templatesData) {
        const templatesMap: { [key: string]: Template } = {};
        templatesData.forEach(t => {
          templatesMap[t.id] = t;
        });
        setTemplates(templatesMap);
      }
    }

    setLoading(false);
  };

  const downloadCard = (card: IDCard) => {
    const template = templates[card.template_id];
    if (!template) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      if (card.photo_url && template.photo_config) {
        const photoImg = new Image();
        photoImg.crossOrigin = 'anonymous';
        photoImg.onload = () => {
          const { x, y, width, height, borderRadius } = template.photo_config;

          ctx.save();
          ctx.beginPath();
          if (borderRadius > 0) {
            ctx.roundRect(x, y, width, height, borderRadius);
          } else {
            ctx.rect(x, y, width, height);
          }
          ctx.clip();
          ctx.drawImage(photoImg, x, y, width, height);
          ctx.restore();

          drawFieldsAndDownload();
        };
        photoImg.onerror = drawFieldsAndDownload;
        photoImg.src = card.photo_url;
      } else {
        drawFieldsAndDownload();
      }

      function drawFieldsAndDownload() {
        if (template.fields_config) {
          template.fields_config.forEach((field) => {
            const value = card.data[field.name] || '';
            ctx.font = `${field.fontWeight} ${field.fontSize}px Arial`;
            ctx.fillStyle = field.color;
            ctx.fillText(value, field.x, field.y);
          });
        }

        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `id-card-${card.id}.png`;
            a.click();
            URL.revokeObjectURL(url);
          }
        });
      }
    };
    img.src = template.image_url;
  };

  const deleteCard = async (id: string) => {
    if (!confirm('Are you sure you want to delete this ID card?')) return;

    const { error } = await supabase.from('id_cards').delete().eq('id', id);
    if (!error) {
      setCards(cards.filter(c => c.id !== id));
    }
  };

  if (loading) {
    return <div className="text-center py-8 text-gray-600">Loading ID cards...</div>;
  }

  if (cards.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-lg shadow-md">
        <p className="text-gray-600">No ID cards created yet. Use bulk upload to create cards.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Generated ID Cards ({cards.length})</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cards.map((card) => {
          const template = templates[card.template_id];
          if (!template) return null;

          return (
            <div key={card.id} className="bg-white rounded-lg shadow-md p-4">
              <div className="mb-4">
                <IDCardPreview template={template} card={card} />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => downloadCard(card)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Download size={18} />
                  Download
                </button>
                <button
                  onClick={() => deleteCard(card.id)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
