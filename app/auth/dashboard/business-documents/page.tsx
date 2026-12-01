'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Archive, Check, Download, FilePlus2, FileText, Pencil, Printer, Search, Share2, X } from 'lucide-react';
import AdminShell from '@/components/admin/AdminShell';

type BusinessDocument = {
  id: string; reference: string; title: string; category: string; content: string;
  review_required: boolean; is_template: boolean; status: string; version: number;
  updated_at: string; updated_by?: string | null;
};

const categories = ['Business & Compliance','Business & Sales','Client Forms','Client Documents','Legal Review Drafts','Finance','Operations','Operations & Finance','General'];

function makePdf(doc: BusinessDocument) {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const margin = 18;
  const pageWidth = pdf.internal.pageSize.getWidth();
  let y = 20;
  pdf.setFillColor(15, 85, 96);
  pdf.rect(0, 0, pageWidth, 13, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.text('BAHARI ASILI SAFARIS', margin, 8.5);
  pdf.setTextColor(22, 24, 26);
  pdf.setFontSize(17);
  pdf.text(pdf.splitTextToSize(doc.title, pageWidth - margin * 2), margin, y + 5);
  y += 18;
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.setTextColor(90, 100, 105);
  pdf.text(`${doc.reference}  |  Version ${doc.version}  |  Updated ${new Date(doc.updated_at).toLocaleDateString()}`, margin, y);
  y += 9;
  if (doc.review_required) {
    pdf.setFillColor(255, 243, 224);
    pdf.rect(margin, y - 4, pageWidth - margin * 2, 12, 'F');
    pdf.setTextColor(145, 75, 0);
    pdf.setFont('helvetica', 'bold');
    pdf.text('REVIEW DRAFT — professional review required before use', margin + 3, y + 3);
    y += 14;
  }
  pdf.setTextColor(22, 24, 26);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  const lines = pdf.splitTextToSize(doc.content, pageWidth - margin * 2);
  for (const line of lines) {
    if (y > 278) { pdf.addPage(); y = 20; }
    pdf.text(line, margin, y);
    y += 5;
  }
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    pdf.setPage(i);
    pdf.setFontSize(8);
    pdf.setTextColor(120, 120, 120);
    pdf.text('Bahari Asili Safaris  •  Internal / controlled document', margin, 289);
    pdf.text(`Page ${i} of ${pages}`, pageWidth - margin, 289, { align: 'right' });
  }
  return pdf;
}

export default function BusinessDocumentsPage() {
  const [documents, setDocuments] = useState<BusinessDocument[]>([]);
  const [selected, setSelected] = useState<BusinessDocument | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('General');
  const [content, setContent] = useState('');
  const [reviewRequired, setReviewRequired] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All categories');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/business-documents', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Could not load documents');
      setDocuments(data.documents || []);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not load documents');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => documents.filter((doc) => {
    const matchesSearch = `${doc.title} ${doc.reference} ${doc.category}`.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (filter === 'All categories' || doc.category === filter);
  }), [documents, search, filter]);

  function openEditor(doc: BusinessDocument) {
    setSelected(doc); setTitle(doc.title); setCategory(doc.category); setContent(doc.content); setReviewRequired(doc.review_required); setNotice('');
  }
  function closeEditor() { setSelected(null); setTitle(''); setContent(''); setCategory('General'); setReviewRequired(false); }

  async function save() {
    if (!title.trim() || !content.trim()) { setNotice('Add a title and content before saving.'); return; }
    setSaving(true); setNotice('');
    try {
      const response = await fetch('/api/admin/business-documents', {
        method: selected?.id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...(selected?.id ? { id: selected.id } : {}), title, category, content, review_required: reviewRequired }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.error || 'Save failed');
      setNotice('Saved successfully. Document version number updated.');
      closeEditor(); await load();
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not save document'); }
    finally { setSaving(false); }
  }

  function exportPdf(doc: BusinessDocument) {
    makePdf(doc).save(`${doc.reference}-${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
  }
  function printPdf(doc: BusinessDocument) {
    const pdf = makePdf(doc);
    const url = URL.createObjectURL(pdf.output('blob'));
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (win) win.addEventListener('load', () => win.print());
    else setNotice('Allow pop-ups to print this document, or use Download PDF.');
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  async function sharePdf(doc: BusinessDocument) {
    const blob = makePdf(doc).output('blob');
    const file = new File([blob], `${doc.reference}.pdf`, { type: 'application/pdf' });
    try {
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        await navigator.share({ title: doc.title, text: `Bahari Asili Safaris — ${doc.reference}`, files: [file] });
      } else {
        exportPdf(doc);
        setNotice('PDF downloaded. Attach it to your email or WhatsApp message to share it.');
      }
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') setNotice('Sharing was not available. Download the PDF and share the file manually.');
    }
  }
  async function archive(doc: BusinessDocument) {
    if (!window.confirm(`Archive “${doc.title}”? It will be removed from the active library.`)) return;
    const response = await fetch(`/api/admin/business-documents?id=${encodeURIComponent(doc.id)}`, { method: 'DELETE' });
    const data = await response.json();
    if (!response.ok || !data.success) { setNotice(data.error || 'Could not archive document'); return; }
    setNotice('Document archived.'); await load();
  }
  function createNew() {
    setSelected(null); setTitle('New business document'); setCategory('General'); setContent('BAHARI ASILI SAFARIS\n\n[Add your document content here]'); setReviewRequired(false);
    setSelected({ id: '', reference: '', title: '', category: 'General', content: '', review_required: false, is_template: false, status: 'active', version: 0, updated_at: new Date().toISOString() });
  }

  return <AdminShell title="Business Documents">
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 md:flex-row md:items-center md:justify-between">
        <div><p className="text-sm font-semibold text-[#0F5560]">Document Centre</p><h2 className="mt-1 text-2xl font-bold text-slate-900">Company templates & working documents</h2><p className="mt-1 max-w-2xl text-sm text-slate-500">Edit, save, print, download and share branded business documents. Changes are stored in the private admin database.</p></div>
        <button onClick={createNew} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0F5560] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b4650]"><FilePlus2 className="h-4 w-4"/>New document</button>
      </div>
      {notice && <div role="status" className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">{notice}</div>}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search document title or reference" className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm"/></div>
        <select value={filter} onChange={e=>setFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"><option>All categories</option>{Array.from(new Set(documents.map(d=>d.category))).sort().map(c=><option key={c}>{c}</option>)}</select>
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="grid grid-cols-[1fr_auto] gap-3 border-b border-slate-100 bg-[#FAF8F4] px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:grid-cols-[1fr_150px_110px_110px]"><span>Document</span><span className="hidden sm:block">Category</span><span className="hidden sm:block">Version</span><span className="text-right">Actions</span></div>
        {loading ? <div className="p-12 text-center text-sm text-slate-500">Loading private document library…</div> : filtered.length === 0 ? <div className="p-12 text-center text-sm text-slate-500">No documents match this search.</div> : filtered.map(doc=><div key={doc.id} className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-slate-100 px-4 py-4 last:border-0 sm:grid-cols-[1fr_150px_110px_110px]">
          <div className="flex min-w-0 items-start gap-3"><div className="rounded-xl bg-[#0F5560]/10 p-2.5 text-[#0F5560]"><FileText className="h-5 w-5"/></div><div className="min-w-0"><p className="truncate font-semibold text-slate-900">{doc.title}</p><p className="mt-1 text-xs text-slate-500">{doc.reference} · {doc.review_required ? 'Review draft' : 'Working template'}{doc.is_template ? ' · Template' : ''}</p></div></div>
          <span className="hidden text-sm text-slate-600 sm:block">{doc.category}</span><span className="hidden text-sm text-slate-600 sm:block">v{doc.version}</span>
          <div className="flex justify-end gap-1"><button title="Edit" onClick={()=>openEditor(doc)} className="rounded-lg p-2 text-[#0F5560] hover:bg-slate-100"><Pencil className="h-4 w-4"/></button><button title="Download PDF" onClick={()=>exportPdf(doc)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"><Download className="h-4 w-4"/></button><button title="Print" onClick={()=>printPdf(doc)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"><Printer className="h-4 w-4"/></button><button title="Share PDF" onClick={()=>void sharePdf(doc)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"><Share2 className="h-4 w-4"/></button><button title="Archive" onClick={()=>void archive(doc)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Archive className="h-4 w-4"/></button></div>
        </div>)}
      </div>
      <p className="text-xs leading-relaxed text-slate-500">Confidentiality: this library is available only to authenticated admin sessions. Review-draft labels are retained on export. Legal agreements and privacy materials require professional review before use.</p>
    </div>

    {selected && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="business-doc-editor-title">
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h3 id="business-doc-editor-title" className="font-bold text-slate-900">{selected.id ? 'Edit document' : 'Create document'}</h3><p className="text-xs text-slate-500">{selected.reference || 'New custom document'} · {selected.id ? `Current version ${selected.version}` : 'New template'}</p></div><button onClick={closeEditor} className="rounded-lg p-2 hover:bg-slate-100" aria-label="Close editor"><X className="h-5 w-5"/></button></div>
        <div className="grid gap-4 overflow-y-auto p-5 lg:grid-cols-[1fr_2fr]">
          <div className="space-y-4"><label className="block text-xs font-semibold text-slate-600">Document title<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={180} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"/></label><label className="block text-xs font-semibold text-slate-600">Category<select value={category} onChange={e=>setCategory(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm">{categories.map(c=><option key={c}>{c}</option>)}</select></label><label className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900"><input type="checkbox" checked={reviewRequired} onChange={e=>setReviewRequired(e.target.checked)} className="mt-0.5"/>Mark as legal / professional review draft</label><div className="rounded-xl bg-[#FAF8F4] p-3 text-xs leading-relaxed text-slate-600">Use plain text and headings. Keep placeholders such as [INSERT AFTER REGISTRATION] until verified. Saving creates a new document version.</div></div>
          <label className="block text-xs font-semibold text-slate-600">Document content<textarea value={content} onChange={e=>setContent(e.target.value)} rows={26} maxLength={60000} className="mt-1 w-full rounded-lg border border-slate-200 p-3 font-mono text-sm leading-6 text-slate-800"/></label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4"><p className="text-xs text-slate-500">{content.length.toLocaleString()} / 60,000 characters</p><div className="flex gap-2"><button onClick={closeEditor} className="rounded-full border border-slate-200 px-4 py-2.5 text-sm font-semibold">Cancel</button><button onClick={()=>void save()} disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-[#0F5560] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : <><Check className="h-4 w-4"/>Save changes</>}</button></div></div>
      </div>
    </div>}
  </AdminShell>;
}
