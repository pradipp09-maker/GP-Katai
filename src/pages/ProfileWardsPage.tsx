import { useMemo, useState } from 'react';
import { Search, UserRound } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';
import { VILLAGE_IMAGES } from '../data/defaultState';
import { LanguageMode, PortalState, ProfileTab } from '../data/types';

interface ProfileWardsPageProps {
  state: PortalState;
  lang: LanguageMode;
}

export function ProfileWardsPage({ state, lang }: ProfileWardsPageProps) {
  const isMr = lang === 'mr';
  const [activeTab, setActiveTab] = useState<ProfileTab>('profile');
  const [query, setQuery] = useState('');

  const normalizedQuery = query.trim().toLowerCase();

  const filteredWards = useMemo(() => {
    if (!normalizedQuery) return state.wards;
    return state.wards.filter(
      (w) =>
        w.wardNo.toLowerCase().includes(normalizedQuery) ||
        w.wardNoMr.includes(query.trim()) ||
        w.area.toLowerCase().includes(normalizedQuery) ||
        w.memberName.toLowerCase().includes(normalizedQuery) ||
        w.contact.toLowerCase().includes(normalizedQuery)
    );
  }, [state.wards, normalizedQuery, query]);

  const filteredMembers = useMemo(() => {
    if (!normalizedQuery) return state.members;
    return state.members.filter(
      (m) =>
        m.name.toLowerCase().includes(normalizedQuery) ||
        m.role.toLowerCase().includes(normalizedQuery) ||
        m.roleMr.includes(query.trim()) ||
        m.ward.toLowerCase().includes(normalizedQuery)
    );
  }, [state.members, normalizedQuery, query]);

  const filteredEmployees = useMemo(() => {
    if (!normalizedQuery) return state.employees;
    return state.employees.filter(
      (e) =>
        e.name.toLowerCase().includes(normalizedQuery) ||
        e.designation.toLowerCase().includes(normalizedQuery) ||
        e.designationMr.includes(query.trim()) ||
        e.email.toLowerCase().includes(normalizedQuery)
    );
  }, [state.employees, normalizedQuery, query]);

  const tabs: { id: ProfileTab; label: string }[] = [
    { id: 'profile', label: isMr ? 'गाव व लोकसंख्या' : 'About & Population' },
    { id: 'wards', label: isMr ? 'प्रभाग माहिती' : 'Ward Directory' },
    { id: 'members', label: isMr ? 'निवडून आलेले सदस्य' : 'Elected Members' },
    { id: 'employees', label: isMr ? 'कर्मचारी वृंद' : 'Employees' },
  ];

  const handleSearchChange = (value: string) => {
    setQuery(value);
    const trimmed = value.trim();
    const lower = trimmed.toLowerCase();
    if (trimmed && activeTab === 'profile') {
      if (
        state.wards.some(
          (w) =>
            w.area.toLowerCase().includes(lower) ||
            w.wardNo.toLowerCase().includes(lower) ||
            w.wardNoMr.includes(trimmed)
        )
      ) {
        setActiveTab('wards');
      } else if (
        state.members.some(
          (m) =>
            m.name.toLowerCase().includes(lower) ||
            m.role.toLowerCase().includes(lower) ||
            m.roleMr.includes(trimmed)
        )
      ) {
        setActiveTab('members');
      } else if (
        state.employees.some(
          (e) =>
            e.name.toLowerCase().includes(lower) ||
            e.designation.toLowerCase().includes(lower) ||
            e.designationMr.includes(trimmed)
        )
      ) {
        setActiveTab('employees');
      }
    }
  };

  return (
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
      {/* Compact Page Banner */}
      <section className="hero-canvas relative overflow-hidden text-light-on-primary rounded-[12px] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div
          className="hero-grid-overlay pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
        <div className="relative max-w-2xl">
          <p className="text-[11px] font-semibold text-accent tracking-wide">
            {isMr
              ? 'अधिकृत ग्राम नोंदी · जनगणना २०११ व LGD'
              : 'Official Village Records · Census 2011 & LGD'}
          </p>
          <h1 className="font-headline text-[22px] sm:text-[24px] font-bold leading-snug mt-0.5">
            {isMr
              ? 'ग्राम प्रोफाइल, प्रभाग, सदस्य व कर्मचारी'
              : 'Village Profile, Wards, Members & Employees'}
          </h1>
          <p className="text-[13px] text-light-primary-container/90 mt-1">
            {isMr
              ? 'लोकसंख्या तपशील, प्रभाग निहाय माहिती, निवडून आलेले सदस्य व ग्रामपंचायत कर्मचारी यादी.'
              : 'Demographics, ward directory, elected representatives, and Gram Panchayat staff roster.'}
          </p>
        </div>
        <div className="relative w-full md:w-72 shrink-0">
          <Search
            className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder={
              isMr
                ? 'प्रभाग, सदस्य किंवा कर्मचारी शोधा...'
                : 'Search ward, member or employee...'
            }
            className="w-full pl-9 pr-3.5 py-2.5 rounded-[8px] border border-light-secondary bg-light-surface text-light-on-surface text-[14px]"
          />
        </div>
      </section>

      {/* Section Tabs */}
      <div
        className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3"
        role="tablist"
        aria-label={isMr ? 'ग्राम प्रोफाइल विभाग' : 'Village Profile Sections'}
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-[8px] text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: About & Population Profile */}
      {activeTab === 'profile' && (
        <section key="profile" className="tab-enter flex flex-col gap-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <article className="bg-light-surface border border-light-outline-variant rounded-[10px] p-4">
              <p className="text-[11px] font-medium text-light-on-surface-variant">
                {isMr ? 'एकूण लोकसंख्या' : 'Total Population'}
              </p>
              <p className="font-headline text-[16px] sm:text-[17px] font-bold text-light-primary mt-1 tabular-nums">
                {state.stats.totalPopulation}
              </p>
            </article>
            <article className="bg-light-surface border border-light-outline-variant rounded-[10px] p-4">
              <p className="text-[11px] font-medium text-light-on-surface-variant">
                {isMr ? 'पुरुष / महिला' : 'Male / Female'}
              </p>
              <p className="font-headline text-[16px] sm:text-[17px] font-bold text-light-primary mt-1 tabular-nums">
                {state.stats.maleCount} / {state.stats.femaleCount}
              </p>
            </article>
            <article className="bg-light-surface border border-light-outline-variant rounded-[10px] p-4">
              <p className="text-[11px] font-medium text-light-on-surface-variant">
                {isMr ? 'कुटुंबे व प्रभाग' : 'Households & Wards'}
              </p>
              <p className="font-headline text-[15px] sm:text-[16px] font-bold text-light-primary mt-1 tabular-nums">
                {state.stats.householdsAndWards}
              </p>
            </article>
            <article className="bg-light-surface border border-light-outline-variant rounded-[10px] p-4">
              <p className="text-[11px] font-medium text-light-on-surface-variant">
                {isMr ? 'एकूण क्षेत्रफळ' : 'Total Area'}
              </p>
              <p className="font-headline text-[15px] sm:text-[16px] font-bold text-light-primary mt-1 tabular-nums">
                {state.stats.totalArea}
              </p>
            </article>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-light-surface border border-light-outline-variant rounded-[10px] p-5 flex flex-col gap-3">
              <h2 className="font-headline text-[16px] font-semibold text-light-primary">
                {isMr ? 'गावाचा इतिहास व भूगोल' : 'Village History & Geography'}
              </h2>
              <p className="text-[14px] leading-relaxed text-light-on-surface">
                {isMr ? state.content.historyBodyMr : state.content.historyBodyEn}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant">
                  <p className="text-[11px] font-medium text-light-secondary">
                    {isMr ? 'स्थापना वर्ष' : 'Establishment Year'}
                  </p>
                  <p className="text-[13px] font-semibold text-light-on-surface mt-0.5 tabular-nums">
                    {state.content.estYear}
                  </p>
                </div>
                <div className="p-3 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant">
                  <p className="text-[11px] font-medium text-light-secondary">
                    {isMr ? 'पिन कोड व LGD संकेतांक' : 'PIN & LGD Codes'}
                  </p>
                  <p className="font-mono text-[12px] font-medium text-light-on-surface mt-0.5 tabular-nums">
                    {isMr
                      ? `पिन ${state.content.pinCode} · गाव ${state.content.lgdCode} · ग्रामपंचायत ${state.content.gpCode}`
                      : `PIN ${state.content.pinCode} · Village ${state.content.lgdCode} · GP ${state.content.gpCode}`}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-light-surface border border-light-outline-variant rounded-[10px] p-5 flex flex-col gap-3">
              <h2 className="font-headline text-[16px] font-semibold text-light-primary">
                {isMr ? 'प्रवर्गनिहाय लोकसंख्या' : 'Category Breakdown'}
              </h2>
              <div className="divide-y divide-light-outline-variant border border-light-outline-variant rounded-[8px]">
                <div className="px-4 py-3 flex justify-between text-[14px]">
                  <span>{isMr ? 'अनुसूचित जाती (SC)' : 'SC'}</span>
                  <span className="font-mono text-[13px] font-medium text-light-primary tabular-nums">
                    {state.stats.categorySC}
                  </span>
                </div>
                <div className="px-4 py-3 flex justify-between text-[14px]">
                  <span>{isMr ? 'अनुसूचित जमाती (ST)' : 'ST'}</span>
                  <span className="font-mono text-[13px] font-medium text-light-primary tabular-nums">
                    {state.stats.categoryST}
                  </span>
                </div>
                <div className="px-4 py-3 flex justify-between text-[14px]">
                  <span>{isMr ? 'इतर मागास / भटके (OBC / NT)' : 'OBC / NT'}</span>
                  <span className="font-mono text-[13px] font-medium text-light-primary tabular-nums">
                    {state.stats.categoryOBC}
                  </span>
                </div>
                <div className="px-4 py-3 flex justify-between text-[14px]">
                  <span>{isMr ? 'सर्वसाधारण' : 'General'}</span>
                  <span className="font-mono text-[13px] font-medium text-light-primary tabular-nums">
                    {state.stats.categoryGeneral}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Tab 2: Ward Directory */}
      {activeTab === 'wards' && (
        <section key="wards" className="tab-enter bg-light-surface border border-light-outline-variant rounded-[12px] overflow-hidden">
          <div className="p-5 border-b border-light-outline-variant flex items-center justify-between gap-4">
            <h2 className="font-headline text-[20px] font-semibold text-light-primary">
              {isMr ? 'प्रभागनिहाय माहिती' : 'Ward-Wise Information'}
            </h2>
            <span className="text-[12px] font-medium text-light-secondary tabular-nums">
              {isMr ? `${filteredWards.length} प्रभाग` : `${filteredWards.length} Wards`}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container border-b border-light-outline-variant">
                <tr>
                  <th className="px-5 py-3 text-[12px] font-semibold text-light-on-surface">
                    {isMr ? 'प्रभाग क्र.' : 'Ward No.'}
                  </th>
                  <th className="px-5 py-3 text-[12px] font-semibold text-light-on-surface">
                    {isMr ? 'परिसर' : 'Ward Area'}
                  </th>
                  <th className="px-5 py-3 text-[12px] font-semibold text-light-on-surface">
                    {isMr ? 'प्रभाग सदस्य' : 'Ward Member'}
                  </th>
                  <th className="px-5 py-3 text-[12px] font-semibold text-light-on-surface text-right">
                    {isMr ? 'लोकसंख्या' : 'Population'}
                  </th>
                  <th className="px-5 py-3 text-[12px] font-semibold text-light-on-surface">
                    {isMr ? 'संपर्क' : 'Contact'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filteredWards.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-[14px] text-light-on-surface-variant">
                      {state.wards.length === 0
                        ? isMr
                          ? 'प्रशासन विभागात नोंद केल्यानंतर अधिकृत प्रभाग माहिती व सदस्य यादी येथे दिसेल.'
                          : 'Official ward-wise boundaries and member assignments will appear here once added in Admin.'
                        : isMr
                          ? `“${query}” साठी कोणताही प्रभाग आढळला नाही.`
                          : `No wards match “${query}”. Clear search to see all wards.`}
                    </td>
                  </tr>
                ) : (
                  filteredWards.map((ward) => (
                    <tr key={ward.id} className="hover:bg-light-surface-container-low">
                      <td className="px-5 py-3.5 font-mono text-[13px] font-medium text-light-primary whitespace-nowrap">
                        {isMr ? ward.wardNoMr : ward.wardNo}
                      </td>
                      <td className="px-5 py-3.5 text-[14px]">{ward.area}</td>
                      <td className="px-5 py-3.5 text-[14px] font-medium">{ward.memberName}</td>
                      <td className="px-5 py-3.5 font-mono text-[13px] text-right tabular-nums">
                        {ward.population}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-[13px] tabular-nums whitespace-nowrap">
                        {ward.contact}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Tab 3: Elected Members */}
      {activeTab === 'members' && (
        <section key="members" className="tab-enter grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMembers.length === 0 ? (
            <div className="md:col-span-2 lg:col-span-3 bg-light-surface border border-light-outline-variant rounded-[12px] p-8 text-center text-[14px] text-light-on-surface-variant">
              {isMr
                ? `“${query}” साठी कोणतेही निवडून आलेले सदस्य आढळले नाहीत.`
                : `No elected members match “${query}”.`}
            </div>
          ) : (
            filteredMembers.map((member) => (
              <article
                key={member.id}
                className="card-lift bg-light-surface border border-light-outline-variant hover:border-light-secondary rounded-[12px] p-5 flex items-center gap-4"
              >
                {member.hasPortrait ? (
                  <SafeImage
                    src={VILLAGE_IMAGES.sarpanch}
                    alt={`${member.name} portrait`}
                    className="w-16 h-16 rounded-[10px] object-cover border border-light-outline-variant shrink-0"
                    fallbackLabel={isMr ? member.roleMr : member.role}
                  />
                ) : (
                  <div className="w-16 h-16 rounded-[10px] bg-light-surface-container flex items-center justify-center text-light-primary border border-light-outline-variant shrink-0">
                    <UserRound className="w-7 h-7" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-light-secondary">
                    {isMr ? member.roleMr : member.role}
                  </p>
                  <p className="text-[16px] font-semibold text-light-on-surface mt-0.5 truncate">
                    {member.name}
                  </p>
                  <p className="text-[12px] text-light-on-surface-variant mt-0.5 tabular-nums">
                    {member.ward} · {member.contact}
                  </p>
                </div>
              </article>
            ))
          )}
        </section>
      )}

      {/* Tab 4: Employees */}
      {activeTab === 'employees' && (
        <section key="employees" className="tab-enter bg-light-surface border border-light-outline-variant rounded-[12px] overflow-hidden">
          <div className="p-5 border-b border-light-outline-variant">
            <h2 className="font-headline text-[20px] font-semibold text-light-primary">
              {isMr ? 'ग्रामपंचायत कर्मचारी वृंद' : 'Gram Panchayat Employees'}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container border-b border-light-outline-variant">
                <tr>
                  <th className="px-5 py-3 text-[12px] font-semibold">
                    {isMr ? 'पूर्ण नाव' : 'Full Name'}
                  </th>
                  <th className="px-5 py-3 text-[12px] font-semibold">
                    {isMr ? 'पदनाम' : 'Designation'}
                  </th>
                  <th className="px-5 py-3 text-[12px] font-semibold">
                    {isMr ? 'मोबाईल' : 'Mobile'}
                  </th>
                  <th className="px-5 py-3 text-[12px] font-semibold">
                    {isMr ? 'ईमेल' : 'Email'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-[14px] text-light-on-surface-variant">
                      {isMr
                        ? `“${query}” साठी कोणतेही कर्मचारी आढळले नाहीत.`
                        : `No employees match “${query}”.`}
                    </td>
                  </tr>
                ) : (
                  filteredEmployees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-light-surface-container-low">
                      <td className="px-5 py-3.5 text-[14px] font-medium">{emp.name}</td>
                      <td className="px-5 py-3.5 text-[14px]">
                        {isMr ? emp.designationMr : emp.designation}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-[13px] tabular-nums whitespace-nowrap">
                        {emp.mobile}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-[13px] whitespace-nowrap">
                        {emp.email}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
