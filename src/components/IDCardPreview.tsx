import { useEffect, useRef } from 'react';
import type { Template, IDCard } from '../lib/supabase';

interface IDCardPreviewProps {
  template: Template;
  card: IDCard;
}

export function IDCardPreview({ template, card }: IDCardPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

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

          drawFields();
        };
        photoImg.onerror = () => {
          drawFields();
        };
        photoImg.src = card.photo_url;
      } else {
        drawFields();
      }

      function drawFields() {
        if (template.fields_config) {
          template.fields_config.forEach((field) => {
            const value = card.data[field.name] || '';
            ctx.font = `${field.fontWeight} ${field.fontSize}px Arial`;
            ctx.fillStyle = field.color;
            ctx.fillText(value, field.x, field.y);
          });
        }
      }
    };

    img.onerror = () => {
      ctx.fillStyle = '#f0f0f0';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#666';
      ctx.font = '16px Arial';
      ctx.fillText('Error loading template image', 10, 30);
    };

    img.src = template.image_url;
  }, [template, card]);

  return <canvas ref={canvasRef} className="max-w-full h-auto border border-gray-300 rounded-lg shadow-sm" />;
}
