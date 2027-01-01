import { useMemo, useState } from 'react';
import { Modal } from '../components/Modal';
import { SafeImage } from '../components/SafeImage';
import { EmptyState } from '../components/ui/EmptyState';
import { FilterTabs } from '../components/ui/FilterTabs';
import { PageBanner } from '../components/ui/PageBanner';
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

const FILTER_LABELS_MR: Record<'All' | GalleryCategory, string> = {
  All: 'सर्व',
  'GP Office': 'ग्रामपंचायत कार्यालय',
  'Gram Sabha': 'ग्रामसभा',
  'Mahila Sabha': 'महिला सभा',
  'Tree Plantation': 'वृक्षारोपण',
  'National Days': 'राष्ट्रीय दिन',
  Works: 'विकास कामे',
};

export function GalleryPage({ gallery, lang }: GalleryPageProps) {
  const [category, setCategory] = useState<'All' | GalleryCategory>('All');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);
  const isMr = lang === 'mr';

  const filteredGallery = useMemo(() => {
    if (category === 'All') return gallery;
    return gallery.filter((g) => g.category === category);
  }, [gallery, category]);

  const catLabel = (cat: 'All' | GalleryCategory) =>
    isMr ? FILTER_LABELS_MR[cat] : cat;

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      <PageBanner
        eyebrow={isMr ? 'छायाचित्र संग्रह' : 'Village Photo Archive'}
        title={isMr ? 'छायाचित्र दालन' : 'Photo Gallery'}
        subtitle={
          isMr
            ? 'ग्रामसभा, महिला सभा, वृक्षारोपण मोहिमा, राष्ट्रीय दिन आणि विकास कामांची छायाचित्रे.'
            : 'Gram Sabha meetings, Mahila Sabha, plantation drives, national days, and village works.'
        }
        rightSlot={
          <span className="text-[12px] font-mono text-accent tabular-nums">
            {isMr ? `${gallery.length} छायाचित्रे` : `${gallery.length} Photos`}
          </span>
        }
      />

      <FilterTabs
        items={GALLERY_FILTERS.map((filter) => ({ id: filter, label: catLabel(filter) }))}
        activeId={category}
        onSelect={setCategory}
        ariaLabel={isMr ? 'श्रेणीनुसार फिल्टर करा' : 'Filter gallery by category'}
        variant="tabs"
      />

      {/* Gallery Grid or Clean Empty State */}
      {filteredGallery.length === 0 ? (
        <EmptyState
          message={
            gallery.length === 0
              ? isMr
                ? 'अद्याप अधिकृत छायाचित्रे अपलोड केलेली नाहीत'
                : 'No official photos uploaded yet'
              : isMr
                ? `“${catLabel(category)}” मध्ये छायाचित्रे नाहीत`
                : `No photos in “${category}”`
          }
          description={
            gallery.length === 0
              ? isMr
                ? 'अधिकृत कर्मचारी प्रशासन विभागात छायाचित्रे अपलोड करू शकतात.'
                : 'Authorized staff can upload village photographs in Admin → Gallery.'
              : isMr
                ? 'इतर छायाचित्रे पाहण्यासाठी दुसरी श्रेणी निवडा.'
                : 'Select another category filter to view available photographs.'
          }
        />
      ) : (
        <div
          key={category}
          className="tab-enter grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch"
        >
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
              className="card-lift bg-light-surface border border-light-outline-variant rounded-[12px] overflow-hidden flex flex-col h-full cursor-pointer group hover:border-light-secondary"
            >
              <div className="overflow-hidden bg-light-surface-container">
                <SafeImage
                  src={item.imageUrl}
                  alt={isMr ? item.titleMr : item.titleEn}
                  className="img-zoom w-full h-44 object-cover"
                  fallbackLabel={isMr ? item.titleMr : item.titleEn}
                />
              </div>
              <div className="p-3.5 flex flex-col gap-1 flex-1">
                <div className="flex items-center gap-2 text-[11px] text-light-outline">
                  <span className="font-semibold text-light-secondary">
                    {catLabel(item.category)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{item.eventDate}</span>
                </div>
                <h2 className="text-[14px] font-semibold text-light-on-surface">
                  {isMr ? item.titleMr : item.titleEn}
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
        title={lightboxItem ? (isMr ? lightboxItem.titleMr : lightboxItem.titleEn) : ''}
        subtitle={
          lightboxItem
            ? `${catLabel(lightboxItem.category)} · ${lightboxItem.eventDate}`
            : ''
        }
      >
        {lightboxItem && (
          <div className="flex flex-col gap-3">
            <SafeImage
              src={lightboxItem.imageUrl}
              alt={isMr ? lightboxItem.titleMr : lightboxItem.titleEn}
              className="w-full max-h-[60vh] object-contain rounded-[8px] bg-light-surface-container"
              fallbackLabel={isMr ? lightboxItem.titleMr : lightboxItem.titleEn}
            />
            <p className="text-[13px] text-light-on-surface-variant leading-relaxed">
              {lightboxItem.caption}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
