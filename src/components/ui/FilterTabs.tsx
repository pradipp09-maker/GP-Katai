export interface FilterTabOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

interface FilterTabsProps<T extends string> {
  items: FilterTabOption<T>[];
  activeId: T;
  onSelect: (id: T) => void;
  ariaLabel: string;
  variant?: 'tabs' | 'filters';
}

export function FilterTabs<T extends string>({
  items,
  activeId,
  onSelect,
  ariaLabel,
  variant = 'tabs',
}: FilterTabsProps<T>) {
  const isTabList = variant === 'tabs';
  return (
    <div
      className={`flex flex-wrap items-center gap-1.5 ${
        isTabList ? 'border-b border-light-outline-variant pb-3' : ''
      }`}
      role={isTabList ? 'tablist' : 'group'}
      aria-label={ariaLabel}
    >
      {items.map((item) => {
        const active = activeId === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role={isTabList ? 'tab' : undefined}
            aria-selected={isTabList ? active : undefined}
            aria-pressed={!isTabList ? active : undefined}
            onClick={() => onSelect(item.id)}
            className={`btn-tactile px-3.5 py-1.5 rounded-[8px] text-[12px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              active
                ? 'bg-light-primary text-light-on-primary shadow-sm'
                : 'bg-light-surface border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
            }`}
          >
            {item.label}
            {item.count !== undefined ? ` (${item.count})` : ''}
          </button>
        );
      })}
    </div>
  );
}
