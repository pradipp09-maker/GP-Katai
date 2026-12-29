import { ChangeEvent, FormEvent, useState } from 'react';
import { Check, FileText, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import {
  ApplicationStatus,
  GrievanceStatus,
  NoticeRecord,
  PortalState,
} from '../../data/types';
import { adminUploadFile } from '../../utils/api';

interface NoticesApplicationsPanelProps {
  state: PortalState;
  adminToken: string;
  onAddNotice: (notice: NoticeRecord) => void;
  onUpdateNotice: (notice: NoticeRecord) => void;
  onDeleteNotice: (id: string) => void;
  onUpdateApplicationStatus: (id: string, status: ApplicationStatus) => void;
  onUpdateGrievance: (id: string, status: GrievanceStatus, adminRemark: string) => void;
  onNotify?: (msg: string, type?: 'success' | 'info') => void;
}

type InboxTab = 'notices' | 'applications' | 'grievances';

export function NoticesApplicationsPanel({
  state,
  adminToken,
  onAddNotice,
  onUpdateNotice,
  onDeleteNotice,
  onUpdateApplicationStatus,
  onUpdateGrievance,
  onNotify,
}: NoticesApplicationsPanelProps) {
  const [subTab, setSubTab] = useState<InboxTab>('notices');
  const [noticeType, setNoticeType] = useState<NoticeRecord['type']>('Gram Sabha');
  const [titleMr, setTitleMr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [date, setDate] = useState('');
  const [venueOrRef, setVenueOrRef] = useState('');
  const [summary, setSummary] = useState('');
  const [documentUrl, setDocumentUrl] = useState('');
  const [documentName, setDocumentName] = useState('');
  const [uploadingNewDoc, setUploadingNewDoc] = useState(false);
  const [uploadingEditDoc, setUploadingEditDoc] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [editingNotice, setEditingNotice] = useState<NoticeRecord | null>(null);
  const [remarkDrafts, setRemarkDrafts] = useState<Record<string, string>>({});

  const tabs: { id: InboxTab; label: string; count: number }[] = [
    { id: 'notices', label: 'Notices', count: state.notices.length },
    { id: 'applications', label: 'Certificate Requests', count: state.applications.length },
    { id: 'grievances', label: 'Grievances & Feedback', count: state.grievances.length },
  ];

  const handleDocUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'new' | 'edit'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError('');
    if (target === 'new') setUploadingNewDoc(true);
    else setUploadingEditDoc(true);
    try {
      const uploaded = await adminUploadFile(adminToken, 'document', file);
      if (target === 'new') {
        setDocumentUrl(uploaded.url);
        setDocumentName(uploaded.filename);
      } else {
        setEditingNotice((prev) =>
          prev
            ? {
                ...prev,
                documentUrl: uploaded.url,
                documentName: uploaded.filename,
                actionLabel: 'PDF',
              }
            : null
        );
      }
      onNotify?.(`Uploaded document: ${uploaded.filename}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Document upload failed.';
      setUploadError(message);
      onNotify?.(message, 'info');
    } finally {
      if (target === 'new') setUploadingNewDoc(false);
      else setUploadingEditDoc(false);
    }
  };

  const handleCreateNotice = (e: FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim() && !titleMr.trim()) return;
    const typeMr = noticeType === 'Gram Sabha' ? 'ग्रामसभा' : 'सर्वसाधारण';
    onAddNotice({
      id: `n-${Date.now()}`,
      type: noticeType,
      typeMr,
      titleMr: titleMr.trim() || titleEn.trim(),
      titleEn: titleEn.trim() || titleMr.trim(),
      date: date.trim() || new Date().toLocaleDateString('en-GB'),
      venueOrRef: venueOrRef.trim() || 'Katai Gram Panchayat',
      actionLabel: documentUrl || noticeType === 'Gram Sabha' ? 'PDF' : 'Details',
      summary: summary.trim() || 'Official notice published by Katai GP Admin.',
      ...(documentUrl ? { documentUrl, documentName: documentName || 'Document' } : {}),
    });
    setTitleMr('');
    setTitleEn('');
    setDate('');
    setVenueOrRef('');
    setSummary('');
    setDocumentUrl('');
    setDocumentName('');
    setUploadError('');
  };

  const handleSaveNoticeEdit = () => {
    if (!editingNotice || (!editingNotice.titleEn.trim() && !editingNotice.titleMr.trim())) return;
    const typeMr = editingNotice.type === 'Gram Sabha' ? 'ग्रामसभा' : 'सर्वसाधारण';
    onUpdateNotice({
      ...editingNotice,
      typeMr,
      titleEn: editingNotice.titleEn.trim() || editingNotice.titleMr.trim(),
      titleMr: editingNotice.titleMr.trim() || editingNotice.titleEn.trim(),
      venueOrRef: editingNotice.venueOrRef.trim() || 'Katai Gram Panchayat',
      actionLabel:
        editingNotice.documentUrl || editingNotice.type === 'Gram Sabha' ? 'PDF' : 'Details',
      summary: editingNotice.summary.trim(),
    });
    setEditingNotice(null);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Inbox Sections">
        {tabs.map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(tab.id)}
              className={`px-3 py-1.5 rounded-[7px] text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          );
        })}
      </div>

      {/* Notices */}
      {subTab === 'notices' && (
        <section className="bg-light-surface border border-light-outline-variant rounded-[10px] p-5 flex flex-col gap-4">
          <div>
            <h2 className="text-[15px] font-semibold text-light-primary">Publish Notices</h2>
            <p className="text-[12px] text-light-on-surface-variant">
              Add, edit, or delete Gram Sabha announcements and general circulars.
            </p>
          </div>

          {state.notices.length === 0 ? (
            <p className="p-6 text-center text-[13px] text-light-on-surface-variant rounded-[8px] bg-light-surface-container-low border border-light-outline-variant">
              No notices published yet.
            </p>
          ) : (
            <div className="divide-y divide-light-outline-variant border border-light-outline-variant rounded-[8px]">
              {state.notices.map((notice) => {
                const isEditing = editingNotice?.id === notice.id;
                if (isEditing && editingNotice) {
                  return (
                    <div
                      key={notice.id}
                      className="p-4 bg-light-surface-container-low flex flex-col gap-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <select
                          aria-label="Edit notice type"
                          value={editingNotice.type}
                          onChange={(e) =>
                            setEditingNotice({
                              ...editingNotice,
                              type: e.target.value as NoticeRecord['type'],
                            })
                          }
                          className="px-3 py-1.5 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
                        >
                          <option value="Gram Sabha">Gram Sabha</option>
                          <option value="General">General</option>
                        </select>
                        <input
                          type="text"
                          aria-label="Edit notice date"
                          value={editingNotice.date}
                          onChange={(e) =>
                            setEditingNotice({ ...editingNotice, date: e.target.value })
                          }
                          className="px-3 py-1.5 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px] font-mono"
                        />
                        <input
                          type="text"
                          aria-label="Edit notice venue"
                          value={editingNotice.venueOrRef}
                          onChange={(e) =>
                            setEditingNotice({ ...editingNotice, venueOrRef: e.target.value })
                          }
                          className="px-3 py-1.5 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          aria-label="Edit Marathi title"
                          value={editingNotice.titleMr}
                          onChange={(e) =>
                            setEditingNotice({ ...editingNotice, titleMr: e.target.value })
                          }
                          placeholder="Marathi Title"
                          className="px-3 py-1.5 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
                        />
                        <input
                          type="text"
                          aria-label="Edit English title"
                          value={editingNotice.titleEn}
                          onChange={(e) =>
                            setEditingNotice({ ...editingNotice, titleEn: e.target.value })
                          }
                          placeholder="English Title"
                          className="px-3 py-1.5 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
                        />
                      </div>
                      <textarea
                        rows={2}
                        aria-label="Edit notice summary"
                        value={editingNotice.summary}
                        onChange={(e) =>
                          setEditingNotice({ ...editingNotice, summary: e.target.value })
                        }
                        className="px-3 py-1.5 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-light-primary bg-light-surface text-[11px] font-semibold text-light-primary cursor-pointer">
                            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{uploadingEditDoc ? 'Uploading...' : 'Attach PDF / Doc'}</span>
                            <input
                              type="file"
                              accept=".pdf,.doc,.docx,.txt,image/jpeg,image/png,image/webp"
                              disabled={uploadingEditDoc}
                              onChange={(e) => void handleDocUpload(e, 'edit')}
                              className="sr-only"
                            />
                          </label>
                          {editingNotice.documentUrl && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] bg-light-surface border border-light-outline-variant text-[11px] text-light-on-surface">
                              <FileText className="w-3.5 h-3.5 text-light-secondary" aria-hidden="true" />
                              <a
                                href={editingNotice.documentUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:underline max-w-[160px] truncate"
                              >
                                {editingNotice.documentName || 'Document'}
                              </a>
                              <button
                                type="button"
                                aria-label="Remove attached document"
                                onClick={() =>
                                  setEditingNotice({
                                    ...editingNotice,
                                    documentUrl: undefined,
                                    documentName: undefined,
                                  })
                                }
                                className="text-light-error cursor-pointer"
                              >
                                <X className="w-3 h-3" aria-hidden="true" />
                              </button>
                            </span>
                          )}
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={handleSaveNoticeEdit}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[6px] bg-light-primary text-light-on-primary text-[12px] font-semibold cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNotice(null)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[6px] border border-light-outline-variant text-light-on-surface text-[12px] font-medium cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }
                return (
                  <div
                    key={notice.id}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-light-secondary tabular-nums">
                        {notice.type} · {notice.date}
                      </p>
                      <p className="text-[13px] font-semibold text-light-on-surface truncate">
                        {notice.titleEn}
                      </p>
                      <p className="text-[12px] text-light-on-surface-variant truncate">
                        {notice.titleMr}
                      </p>
                      {notice.documentUrl && (
                        <a
                          href={notice.documentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-light-primary hover:underline"
                        >
                          <FileText className="w-3 h-3" aria-hidden="true" />
                          <span>{notice.documentName || 'Attached Document'}</span>
                        </a>
                      )}
                    </div>
                    <div className="inline-flex items-center gap-1.5 self-start sm:self-center shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingNotice({ ...notice })}
                        aria-label={`Edit notice ${notice.titleEn}`}
                        className="p-1.5 rounded-[6px] text-light-primary hover:bg-light-surface-container cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteNotice(notice.id)}
                        aria-label={`Delete notice ${notice.titleEn}`}
                        className="p-1.5 rounded-[6px] text-light-error hover:bg-light-error-container/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <form
            onSubmit={handleCreateNotice}
            className="p-4 rounded-[8px] bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2.5"
          >
            <p className="text-[13px] font-semibold text-light-primary">New Notice</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={noticeType}
                onChange={(e) => setNoticeType(e.target.value as NoticeRecord['type'])}
                className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
              >
                <option value="Gram Sabha">Gram Sabha</option>
                <option value="General">General</option>
              </select>
              <input
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="Date (DD/MM/YYYY)"
                className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px] font-mono"
              />
              <input
                type="text"
                value={venueOrRef}
                onChange={(e) => setVenueOrRef(e.target.value)}
                placeholder="Venue or Reference"
                className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={titleMr}
                onChange={(e) => setTitleMr(e.target.value)}
                placeholder="Marathi Title"
                className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
              />
              <input
                type="text"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="English Title"
                className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
              />
            </div>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Short summary..."
              className="px-3 py-2 rounded-[7px] border border-light-outline-variant bg-light-surface text-[12px]"
            />
            {uploadError && (
              <div className="p-2.5 rounded-[7px] bg-light-error-container text-on-error-container text-[12px]">
                {uploadError}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] border border-light-primary bg-light-surface text-[12px] font-semibold text-light-primary hover:bg-light-surface-container cursor-pointer">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploadingNewDoc ? 'Uploading...' : 'Upload Document (PDF / Doc)'}</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.txt,image/jpeg,image/png,image/webp"
                    disabled={uploadingNewDoc}
                    onChange={(e) => void handleDocUpload(e, 'new')}
                    className="sr-only"
                  />
                </label>
                {documentUrl && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-light-surface border border-light-outline-variant text-[12px] text-light-on-surface">
                    <FileText className="w-3.5 h-3.5 text-light-secondary" aria-hidden="true" />
                    <a
                      href={documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline max-w-[200px] truncate"
                    >
                      {documentName || 'Attached Document'}
                    </a>
                    <button
                      type="button"
                      aria-label="Remove uploaded document"
                      onClick={() => {
                        setDocumentUrl('');
                        setDocumentName('');
                      }}
                      className="text-light-error cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </span>
                )}
              </div>
              <button
                type="submit"
                disabled={uploadingNewDoc}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[7px] bg-light-primary text-light-on-primary text-[12px] font-semibold cursor-pointer disabled:opacity-60"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Notice
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Certificate Requests */}
      {subTab === 'applications' && (
        <section className="bg-light-surface border border-light-outline-variant rounded-[10px] overflow-hidden">
          <div className="p-4 border-b border-light-outline-variant">
            <h2 className="text-[15px] font-semibold text-light-primary">
              Certificate Requests
            </h2>
            <p className="text-[12px] text-light-on-surface-variant">
              Update status so citizens can track progress with their ID.
            </p>
          </div>
          {state.applications.length === 0 ? (
            <p className="p-8 text-center text-[13px] text-light-on-surface-variant">
              No certificate requests submitted yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container border-b border-light-outline-variant">
                  <tr>
                    <th className="px-4 py-2.5 text-[11px] font-semibold">ID</th>
                    <th className="px-4 py-2.5 text-[11px] font-semibold">Applicant</th>
                    <th className="px-4 py-2.5 text-[11px] font-semibold">Service</th>
                    <th className="px-4 py-2.5 text-[11px] font-semibold">Date</th>
                    <th className="px-4 py-2.5 text-[11px] font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant text-[13px]">
                  {state.applications.map((app) => (
                    <tr key={app.id}>
                      <td className="px-4 py-2.5 font-mono text-[12px] text-light-primary whitespace-nowrap">
                        {app.id}
                      </td>
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-light-on-surface">{app.applicantName}</p>
                        <p className="text-[11px] text-light-on-surface-variant tabular-nums">
                          {app.wardNo} · {app.mobile}
                        </p>
                      </td>
                      <td className="px-4 py-2.5">{app.serviceName}</td>
                      <td className="px-4 py-2.5 font-mono text-[12px] tabular-nums whitespace-nowrap">
                        {app.submittedDate}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <select
                          aria-label={`Status for ${app.id}`}
                          value={app.status}
                          onChange={(e) =>
                            onUpdateApplicationStatus(app.id, e.target.value as ApplicationStatus)
                          }
                          className="px-2.5 py-1 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px] font-medium text-light-primary"
                        >
                          <option value="Submitted">Submitted</option>
                          <option value="Under Review">Under Review</option>
                          <option value="Approved">Approved</option>
                          <option value="Ready for Pickup">Ready for Pickup</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Grievances & Feedback */}
      {subTab === 'grievances' && (
        <section className="bg-light-surface border border-light-outline-variant rounded-[10px] overflow-hidden">
          <div className="p-4 border-b border-light-outline-variant">
            <h2 className="text-[15px] font-semibold text-light-primary">
              Grievances &amp; Feedback
            </h2>
            <p className="text-[12px] text-light-on-surface-variant">
              Update status and add a short reply visible when citizens check their tracking ID.
            </p>
          </div>
          {state.grievances.length === 0 ? (
            <p className="p-8 text-center text-[13px] text-light-on-surface-variant">
              No grievances or feedback received yet.
            </p>
          ) : (
            <div className="divide-y divide-light-outline-variant">
              {state.grievances.map((g) => (
                <div key={g.id} className="p-4 flex flex-col gap-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="text-[12px]">
                      <span className="font-mono font-semibold text-light-primary">{g.id}</span>
                      <span className="text-light-outline mx-1.5" aria-hidden="true">·</span>
                      <span className="font-medium text-light-on-surface">
                        {g.category} ({g.wardNo})
                      </span>
                      <span className="text-light-outline mx-1.5" aria-hidden="true">·</span>
                      <span className="text-light-on-surface-variant tabular-nums">
                        {g.citizenName} · {g.mobile}
                      </span>
                    </div>
                    <select
                      aria-label={`Status for ${g.id}`}
                      value={g.status}
                      onChange={(e) =>
                        onUpdateGrievance(
                          g.id,
                          e.target.value as GrievanceStatus,
                          remarkDrafts[g.id] ?? g.adminRemark
                        )
                      }
                      className="px-2.5 py-1 rounded-[6px] border border-light-outline-variant bg-light-surface text-[12px] font-medium text-light-primary self-start sm:self-center"
                    >
                      <option value="Submitted">Submitted</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>
                  <p className="text-[13px] text-light-on-surface">{g.description}</p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={remarkDrafts[g.id] ?? g.adminRemark}
                      onChange={(e) =>
                        setRemarkDrafts((prev) => ({ ...prev, [g.id]: e.target.value }))
                      }
                      placeholder="Write a short official reply..."
                      className="flex-1 px-3 py-1.5 rounded-[7px] border border-light-outline-variant text-[12px]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateGrievance(g.id, g.status, remarkDrafts[g.id] ?? g.adminRemark)
                      }
                      className="px-3.5 py-1.5 rounded-[7px] bg-light-primary text-light-on-primary text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Save Reply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
