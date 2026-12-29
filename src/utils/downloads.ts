import { DeclarationForm, NoticeRecord, PortalState } from '../data/types';

function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadDeclarationDocument(form: DeclarationForm, state: PortalState) {
  const html = `<!doctype html>
<html lang="mr">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(form.titleEn)} — Katai Gram Panchayat</title>
  <style>
    body { font-family: "Noto Sans Devanagari", system-ui, sans-serif; max-width: 720px; margin: 40px auto; padding: 32px; color: #0b1c30; border: 2px solid #12345a; }
    h1 { font-size: 20px; margin: 0 0 4px; color: #12345a; }
    .sub { font-size: 13px; color: #245c89; margin: 0 0 24px; border-bottom: 2px solid #e5b957; padding-bottom: 12px; }
    .field { display: flex; justify-content: space-between; border-bottom: 1px dashed #64748b; padding: 14px 0 6px; margin-bottom: 10px; font-size: 14px; }
    .declaration { margin-top: 28px; line-height: 1.7; font-size: 14px; background: #f8fafc; padding: 16px; border: 1px solid #cbd5e1; }
    .sig { margin-top: 56px; display: flex; justify-content: space-between; font-size: 13px; }
  </style>
</head>
<body>
  <h1>ग्रामपंचायत कटाई • Katai Gram Panchayat</h1>
  <p class="sub">${escapeHtml(state.content.locationMr)} | ${escapeHtml(state.content.locationEn)} | GP Code: ${escapeHtml(state.content.gpCode)}</p>
  <h2>${escapeHtml(form.titleMr)} / ${escapeHtml(form.titleEn)}</h2>
  <p>${escapeHtml(form.description)}</p>
  ${form.fields.map((f) => `<div class="field"><strong>${escapeHtml(f)}:</strong><span>_________________________________</span></div>`).join('')}
  <div class="declaration">
    मी खाली सही करणारा/करणारी सत्यप्रतिज्ञेवर घोषित करतो/करते की, वर नमूद केलेली सर्व माहिती माझ्या माहितीप्रमाणे व समजुतीप्रमाणे खरी व अचूक आहे.<br/>
    I hereby solemnly declare that all particulars stated above are true and accurate to the best of my knowledge and belief.
  </div>
  <div class="sig">
    <div>दिनांक / Date: ____ / ____ / 202__</div>
    <div>अर्जदाराची स्वाक्षरी / Applicant Signature: __________________</div>
  </div>
</body>
</html>`;
  triggerFileDownload(html, `${form.id}-katai-gp-form.html`, 'text/html;charset=utf-8');
}

export function downloadNoticeSummary(notice: NoticeRecord, state: PortalState) {
  const text = [
    'GRAM PANCHAYAT KATAI / ग्रामपंचायत कटाई',
    `${state.content.locationEn}`,
    `${state.content.locationMr}`,
    `GP Code: ${state.content.gpCode} | Phone: ${state.content.phone}`,
    '------------------------------------------------------------',
    `Type: ${notice.type} (${notice.typeMr})`,
    `Date: ${notice.date}`,
    `Reference / Venue: ${notice.venueOrRef}`,
    '',
    `Title (MR): ${notice.titleMr}`,
    `Title (EN): ${notice.titleEn}`,
    '',
    'Summary:',
    notice.summary,
    '',
    'Authorized Signatory — Gramsevak, Katai Gram Panchayat',
  ].join('\n');
  triggerFileDownload(text, `notice-${notice.id}-katai-gp.txt`, 'text/plain;charset=utf-8');
}

export function exportPortalBackupJson(state: PortalState) {
  const json = JSON.stringify(state, null, 2);
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerFileDownload(json, `katai-gp-cms-backup-${dateStamp}.json`, 'application/json');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
