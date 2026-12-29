import { useMemo, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { Modal } from '../components/Modal';
import { SafeImage } from '../components/SafeImage';
import { GalleryCategory, GalleryItem, LanguageMode } from '../data/types';

interface GalleryPageProps {
  gallery: GalleryItem[];
  lang: LanguageMode;
}

const GALLERY_FILTERS: ('All' | GalleryCategory)[] = [
  'All',
  'GP Office',
  'Gram Sabha',
  'Mahila Sabha',
  'Tree Plantation',
  'National Days',
  'Works',
];

export function GalleryPage({ gallery, lang }: GalleryPageProps) {
  const [category, setCategory] = useState<'All' | GalleryCategory>('All');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const filteredGallery = useMemo(() => {
    if (category === 'All') return gallery;
    return gallery.filter((g) => g.category === category);
  }, [gallery, category]);

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      {/* Compact Page Banner */}
      <section className="bg-light-primary text-light-on-primary rounded-[12px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold text-accent uppercase tracking-wide">
            {lang === 'mr' ? 'छायाचित्र दालन' : 'Village Photo Archive'}
          </p>
          <h1 className="font-headline text-[20px] sm:text-[22px] font-bold leading-snug mt-0.5">
            {lang === 'mr' ? 'ग्रामपंचायत छायाचित्र दालन' : 'Photo Gallery'}
          </h1>
          <p className="text-[13px] text-light-primary-container mt-0.5">
            Gram Sabha meetings, Mahila Sabha, plantation drives, national days, and village works.
          </p>
        </div>
        <span className="text-[12px] font-mono text-accent shrink-0 tabular-nums">
          {gallery.length} Photos
        </span>
      </section>

      {/* Category Filter Row */}
      <div
        className="flex flex-wrap items-center gap-1.5 border-b border-light-outline-variant pb-3"
        role="group"
        aria-label="Filter gallery by category"
      >
        {GALLERY_FILTERS.map((filter) => {
          const active = category === filter;
          return (
            <button
              key={filter}
              type="button"
              onClick={() => setCategory(filter)}
              className={`px-3 py-1.5 rounded-[8px] text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
              }`}
            >
              {filter}
            </button>
          );
        })}
      </div>

      {/* Gallery Grid or Clean Empty State */}
      {filteredGallery.length === 0 ? (
        <div className="bg-light-surface border border-light-outline-variant rounded-[10px] p-12 flex flex-col items-center justify-center text-center gap-2">
          <ImageIcon className="w-8 h-8 text-light-outline" aria-hidden="true" />
          <p className="text-[14px] font-semibold text-light-primary">
            {gallery.length === 0 ? 'No official photos uploaded yet' : `No photos in “${category}”`}
          </p>
          <p className="text-[13px] text-light-on-surface-variant max-w-md">
            {gallery.length === 0
              ? 'Authorized staff can upload village photographs in Admin → Gallery.'
              : 'Select another category filter to view available photographs.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {filteredGallery.map((item) => (
            <article
              key={item.id}
              onClick={() => setLightboxItem(item)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setLightboxItem(item);
                }
              }}
              className="bg-light-surface border border-light-outline-variant rounded-[10px] overflow-hidden flex flex-col h-full cursor-pointer group hover:border-light-secondary transition-colors"
            >
              <div className="overflow-hidden bg-light-surface-container">
                <SafeImage
                  src={item.imageUrl}
                  alt={item.titleEn}
                  className="w-full h-44 object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  fallbackLabel={item.titleEn}
                />
              </div>
              <div className="p-3.5 flex flex-col gap-1 flex-1">
                <div className="flex items-center gap-2 text-[11px] text-light-outline">
                  <span className="font-semibold text-light-secondary">{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{item.eventDate}</span>
                </div>
                <h2 className="text-[14px] font-semibold text-light-on-surface">
                  {lang === 'mr' ? item.titleMr : item.titleEn}
                </h2>
                <p className="text-[12px] text-light-on-surface-variant leading-relaxed">
                  {item.caption}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Lightbox Modal */}
      <Modal
        isOpen={Boolean(lightboxItem)}
        onClose={() => setLightboxItem(null)}
        title={lightboxItem?.titleEn || ''}
        subtitle={lightboxItem ? `${lightboxItem.category} · ${lightboxItem.eventDate}` : ''}
      >
        {lightboxItem && (
          <div className="flex flex-col gap-3">
            <SafeImage
              src={lightboxItem.imageUrl}
              alt={lightboxItem.titleEn}
              className="w-full max-h-[60vh] object-contain rounded-[8px] bg-light-surface-container"
              fallbackLabel={lightboxItem.titleEn}
            />
            <p className="text-[13px] font-semibold text-light-primary">{lightboxItem.titleMr}</p>
            <p className="text-[13px] text-light-on-surface-variant leading-relaxed">
              {lightboxItem.caption}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
