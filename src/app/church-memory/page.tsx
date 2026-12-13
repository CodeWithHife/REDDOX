"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import "../portal/portal-dashboard.css";

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    landmark: <><path d="M3 21h18M5 18h14M6 10v8M10 10v8M14 10v8M18 10v8M12 3l9 5H3l9-5z" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    scale: <><path d="M12 3v18M5 7h14M5 7l-3 7h6L5 7zm14 0l-3 7h6l-3-7zM8 21h8" /></>,
    library: <><path d="M4 19.5A2.5 2.5 0 016.5 17H20V4H6.5A2.5 2.5 0 004 6.5v13zM8 7h8M8 11h8" /></>,
    users: <><path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zm7-1a3 3 0 010 6M21 21v-2a4 4 0 00-3-3.87" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    file: <><path d="M14 2H6a2 2 0 00-2 2v16h16V8l-6-6zM14 2v6h6M8 13h8M8 17h8" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    book: <><path d="M4 19.5A2.5 2.5 0 016.5 17H20V4H6.5A2.5 2.5 0 004 6.5v13zM8 7h8M8 11h8" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const Landmark = (props: { size?: number }) => <Icon name="landmark" {...props} />;
const CalendarDays = (props: { size?: number }) => <Icon name="calendar" {...props} />;
const Scale = (props: { size?: number }) => <Icon name="scale" {...props} />;
const Library = (props: { size?: number }) => <Icon name="library" {...props} />;
const UsersRound = (props: { size?: number }) => <Icon name="users" {...props} />;
const Search = (props: { size?: number }) => <Icon name="search" {...props} />;
const Plus = (props: { size?: number }) => <Icon name="plus" {...props} />;
const FileText = (props: { size?: number }) => <Icon name="file" {...props} />;
const Clock3 = (props: { size?: number }) => <Icon name="clock" {...props} />;
const BookOpen = (props: { size?: number }) => <Icon name="book" {...props} />;

const tabs = [
  { id: "overview", label: "Overview", icon: Landmark },
  { id: "meetings", label: "Meetings & Decisions", icon: CalendarDays },
  { id: "timeline", label: "Timeline", icon: Clock3 },
  { id: "library", label: "Knowledge Library", icon: Library },
  { id: "handovers", label: "Handovers", icon: UsersRound },
  { id: "reports", label: "Saturday Report", icon: Scale },
] as const;

type TabId = (typeof tabs)[number]["id"];

export default function ChurchMemoryPage() {
  return (
    <Suspense fallback={<main className="portal-root" style={{ minHeight: "100vh", margin: 0 }}><div className="portal-cd portal-emp"><h3>Loading Church Memory...</h3></div></main>}>
      <ChurchMemoryContent />
    </Suspense>
  );
}

function ChurchMemoryContent() {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabId>((searchParams.get("tab") as TabId) || "overview");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [records, setRecords] = useState<any>({
    meetings: [], decisions: [], timeline: [], documents: [], handovers: [], "weekly-reports": [],
  });
  const [busy, setBusy] = useState(false);

  const loadResource = async (resource: string) => {
    const response = await fetch(`/api/church-memory/${resource}${search ? `?search=${encodeURIComponent(search)}` : ""}`, { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || `Could not load ${resource}.`);
    return result.records || [];
  };

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const resources = ["meetings", "decisions", "timeline", "documents", "handovers", "weekly-reports"];
      const values = await Promise.all(resources.map(loadResource));
      setRecords(Object.fromEntries(resources.map((resource, index) => [resource, values[index]])));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load Church Memory.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (search.trim()) {
        void loadAll();
      }
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [search]);

  const updateRecord = async (resource: string, payload: Record<string, unknown>) => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/church-memory/${resource}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update record.");
      await loadAll();
      return result.record;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update record.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const deleteRecord = async (resource: string, id: string) => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/church-memory/${resource}?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not archive or remove record.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not archive or remove record.");
    } finally {
      setBusy(false);
    }
  };

  const saveRecord = async (resource: string, payload: Record<string, unknown>) => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/church-memory/${resource}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save record.");
      await loadAll();
      return result.record;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save record.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const totalRecords =
    records.meetings.length + records.decisions.length + records.timeline.length +
    records.documents.length + records.handovers.length;
  const ongoingResponsibilities = records.decisions.filter((decision: any) => decision.status !== "Completed").length;

  const searchResults = useMemo(() => {
    if (!search.trim()) return [];
    const query = search.toLowerCase();
    const groups = [
      ["Meeting", records.meetings, (item: any) => item.title || item.notes],
      ["Decision", records.decisions, (item: any) => `${item.title} ${item.description || ""}`],
      ["Timeline", records.timeline, (item: any) => `${item.title} ${item.description || ""}`],
      ["Document", records.documents, (item: any) => `${item.title} ${item.file_name || ""}`],
      ["Handover", records.handovers, (item: any) => `${item.outgoing_leader_name} ${item.incoming_leader_name} ${item.department_or_role}`],
    ] as const;
    return groups.flatMap(([type, items, text]) =>
      (items as any[]).filter((item) => String(text(item)).toLowerCase().includes(query)).map((item) => ({ type, item }))
    ).slice(0, 12);
  }, [search, records]);

  return (
    <main className="portal-root" style={{ minHeight: "100vh", margin: 0 }}>
      <div className="portal-glow" />
      <div className="portal-app" style={{ maxWidth: 1440 }}>
        <aside className="portal-sb" style={{ position: "sticky", top: 18, height: "calc(100vh - 36px)" }}>
          <Link href="/portal" className="portal-brand">
            <span className="portal-logo-box"><span style={{ fontWeight: 800 }}>R</span></span>
            <span className="portal-brand-text">RED<span className="portal-brand-dox">DOX</span></span>
          </Link>
          <nav className="portal-nav">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button key={tab.id} type="button" className={`portal-nav-item ${activeTab === tab.id ? "active" : ""}`} onClick={() => setActiveTab(tab.id)}>
                  <Icon size={18} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
          <Link href="/portal" className="portal-btn sm" style={{ margin: 14, justifyContent: "center" }}>Back to Portal</Link>
        </aside>

        <main className="portal-main">
          <header className="portal-tb">
            <div>
              <h1 style={{ margin: 0, fontSize: 19 }}>Church Memory</h1>
            </div>
            <div className="portal-srch" style={{ maxWidth: 420 }}>
              <Search size={16} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search meetings, decisions, timeline, documents..." />
            </div>
          </header>

          <div className="portal-vw">
            {error && <div className="portal-cd" style={{ marginBottom: 16, color: "#b42318" }}>{error}</div>}
            {loading ? (
              <div className="portal-cd portal-emp"><h3>Loading Church Memory...</h3></div>
            ) : activeTab === "overview" ? (
              <>
                {search.trim() && searchResults.length > 0 && (
                  <div className="portal-cd" style={{ marginBottom: 18 }}>
                    <h3 style={{ marginTop: 0 }}>Search Results</h3>
                    {searchResults.map(({ type, item }, index) => (
                      <button key={`${type}-${item.id || index}`} type="button" className="portal-li" style={{ width: "100%", border: 0, background: "transparent", textAlign: "left" }} onClick={() => { const tabMap: Record<string, TabId> = { Meeting: "meetings", Decision: "meetings", Timeline: "timeline", Document: "library", Handover: "handovers" }; setActiveTab(tabMap[String(type)] || "overview"); }}>
                        <span className="portal-pill">{type}</span>
                        <strong style={{ marginLeft: 10 }}>{item.title || item.department_or_role || item.full_name || item.file_name}</strong>
                      </button>
                    ))}
                  </div>
                )}

                <div className="portal-hd">
                  <div><h1>Church Memory</h1><p>Preserved knowledge, decisions, milestones, and leadership history.</p></div>
                  <button type="button" className="portal-btn p" onClick={() => setActiveTab("meetings")}><Plus size={16} /><span>Add Record</span></button>
                </div>

                <div className="portal-gs">
                  <div className="portal-cd portal-st"><small>Total Records</small><b>{totalRecords}</b></div>
                  <div className="portal-cd portal-st"><small>Meetings Recorded</small><b>{records.meetings.length}</b></div>
                  <div className="portal-cd portal-st"><small>Decisions Recorded</small><b>{records.decisions.length}</b></div>
                  <div className="portal-cd portal-st"><small>Ongoing Responsibilities</small><b>{ongoingResponsibilities}</b></div>
                </div>

                <div className="portal-cd" style={{ marginTop: 18 }}>
                  <h3>Recent Memory Activity</h3>
                  {[...records.decisions, ...records.meetings, ...records.timeline, ...records.documents, ...records.handovers]
                    .sort((a: any, b: any) => new Date(b.updated_at || b.created_at || 0).getTime() - new Date(a.updated_at || a.created_at || 0).getTime())
                    .slice(0, 8)
                    .map((record: any) => (
                      <div key={record.id} className="portal-li">
                        <span className="portal-a"><BookOpen size={16} /></span>
                        <div><strong>{record.title || record.department_or_role || record.outgoing_leader_name}</strong><small>{record.department || record.meeting_type || record.category || record.document_type || "Handover"}</small></div>
                      </div>
                    ))}
                </div>
              </>
            ) : activeTab === "meetings" ? (
              <MeetingsView records={records} busy={busy} onSave={saveRecord} onUpdate={updateRecord} onDelete={deleteRecord} onReload={loadAll} />
            ) : activeTab === "timeline" ? (
              <TimelineView records={records.timeline} busy={busy} onSave={saveRecord} onUpdate={updateRecord} onDelete={deleteRecord} />
            ) : activeTab === "library" ? (
              <DocumentsView records={records.documents} busy={busy} onSave={saveRecord} onDelete={deleteRecord} />
            ) : activeTab === "handovers" ? (
              <HandoversView records={records.handovers} busy={busy} onSave={saveRecord} onUpdate={updateRecord} onDelete={deleteRecord} />
            ) : (
              <WeeklyReportView records={records["weekly-reports"]} />
            )}
          </div>
        </main>
      </div>
    </main>
  );
}

function MeetingsView({ records, busy, onSave, onUpdate, onDelete, onReload }: any) {
  const [showForm, setShowForm] = useState(false);
  const [showDecisionForm, setShowDecisionForm] = useState(false);
  const [meeting, setMeeting] = useState({ title: "", meeting_type: "Leadership Meeting", meeting_date: new Date().toISOString().slice(0, 10), attendees: "", notes: "", is_confidential: false });
  const [decision, setDecision] = useState({ meeting_id: "", title: "", description: "", date_made: new Date().toISOString().slice(0, 10), assigned_to_name: "", department: "", deadline: "", status: "Pending", completion_notes: "" });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const saved = await onSave("meetings", { ...meeting, attendees: meeting.attendees.split(",").map((name) => name.trim()).filter(Boolean) });
    if (saved) { setShowForm(false); await onReload(); }
  };

  const submitDecision = async (formEvent: React.FormEvent) => {
    formEvent.preventDefault();
    if (!decision.title.trim() || !decision.meeting_id) return;
    const saved = await onSave("decisions", decision);
    if (saved) { setShowDecisionForm(false); await onReload(); }
  };

  return <>
    <div className="portal-hd"><div><h1>Meetings & Decisions</h1><p>Meeting minutes and permanent responsibility tracking.</p></div><div className="portal-acts"><button className="portal-btn p" onClick={() => setShowDecisionForm(true)}><Plus size={16} /> Add Decision</button><button className="portal-btn p" onClick={() => setShowForm(true)}><Plus size={16} /> Add Meeting</button></div></div>
    {showForm && <form className="portal-cd" onSubmit={submit} style={{ marginBottom: 18 }}>
      <div className="portal-fi"><label>Title</label><input value={meeting.title} onChange={(event) => setMeeting({ ...meeting, title: event.target.value })} required /></div>
      <div className="portal-fi"><label>Meeting Type</label><input value={meeting.meeting_type} onChange={(event) => setMeeting({ ...meeting, meeting_type: event.target.value })} /></div>
      <div className="portal-fi"><label>Meeting Date</label><input type="date" value={meeting.meeting_date} onChange={(event) => setMeeting({ ...meeting, meeting_date: event.target.value })} /></div>
      <div className="portal-fi"><label>Attendees (comma separated)</label><input value={meeting.attendees} onChange={(event) => setMeeting({ ...meeting, attendees: event.target.value })} /></div>
      <div className="portal-fi"><label>Notes</label><textarea value={meeting.notes} onChange={(event) => setMeeting({ ...meeting, notes: event.target.value })} /></div>
      <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={meeting.is_confidential} onChange={(event) => setMeeting({ ...meeting, is_confidential: event.target.checked })} /> Confidential</label>
      <button className="portal-btn p" disabled={busy} type="submit">{busy ? "Saving..." : "Save Meeting"}</button>
    </form>}
    {showDecisionForm && <form className="portal-cd" onSubmit={submitDecision} style={{ marginBottom: 18 }}>
      <div className="portal-fi"><label>Source Meeting</label><select value={decision.meeting_id} onChange={(event) => setDecision({ ...decision, meeting_id: event.target.value })} required><option value="">Select meeting</option>{records.meetings.map((meeting: any) => <option key={meeting.id} value={meeting.id}>{meeting.title}</option>)}</select></div>
      <div className="portal-fi"><label>Decision Title</label><input value={decision.title} onChange={(event) => setDecision({ ...decision, title: event.target.value })} required /></div>
      <div className="portal-fi"><label>Description</label><textarea value={decision.description} onChange={(event) => setDecision({ ...decision, description: event.target.value })} /></div>
      <div className="portal-fi"><label>Assigned To</label><input value={decision.assigned_to_name} onChange={(event) => setDecision({ ...decision, assigned_to_name: event.target.value })} /></div>
      <div className="portal-fi"><label>Department</label><input value={decision.department} onChange={(event) => setDecision({ ...decision, department: event.target.value })} /></div>
      <div className="portal-fi"><label>Deadline</label><input type="date" value={decision.deadline} onChange={(event) => setDecision({ ...decision, deadline: event.target.value })} /></div>
      <div className="portal-fi"><label>Status</label><select value={decision.status} onChange={(event) => setDecision({ ...decision, status: event.target.value })}><option>Pending</option><option>In Progress</option><option>Completed</option></select></div>
      {decision.status === "Completed" && <div className="portal-fi"><label>Completion Notes</label><textarea value={decision.completion_notes} onChange={(event) => setDecision({ ...decision, completion_notes: event.target.value })} /></div>}
      <button className="portal-btn p" disabled={busy} type="submit">Save Decision</button>
    </form>}
    <div className="portal-cd">
      {records.meetings.length ? records.meetings.map((meeting: any) => <div key={meeting.id} className="portal-li"><span className="portal-a"><CalendarDays size={16} /></span><div><strong>{meeting.title}</strong><small>{meeting.meeting_type} · {meeting.meeting_date} · {meeting.attendees?.length || 0} attendees</small></div>{meeting.is_confidential && <span className="portal-pill no">Confidential</span>}<button className="portal-btn sm" type="button" disabled={busy} onClick={() => onDelete("meetings", meeting.id)}>Archive</button></div>) : <div className="portal-emp"><h3>No meetings recorded</h3><p>Add the first meeting to begin preserving church memory.</p></div>}
      {records.decisions.length > 0 && <div style={{ marginTop: 18 }}><h3>Decision Register</h3>{records.decisions.map((decision: any) => <div key={decision.id} className="portal-li"><span className="portal-a"><Scale size={16} /></span><div><strong>{decision.title}</strong><small>{decision.department || "Church-wide"} · Assigned to {decision.assigned_to_name || "Unassigned"} · Deadline {decision.deadline || "None"}</small>{decision.status === "Completed" && decision.completion_notes && <p style={{ margin: "4px 0 0", color: "var(--mu)" }}>{decision.completion_notes}</p>}</div><select value={decision.status} disabled={busy} onChange={(event) => void onUpdate("decisions", { id: decision.id, status: event.target.value, completion_notes: event.target.value === "Completed" ? decision.completion_notes || "Completed" : decision.completion_notes || null })}><option>Pending</option><option>In Progress</option><option>Completed</option></select></div>)}</div>}
    </div>
  </>;
}

function TimelineView({ records, busy, onSave }: any) {
  const [showForm, setShowForm] = useState(false);
  const [item, setItem] = useState({ title: "", description: "", event_date: new Date().toISOString().slice(0, 10), category: "Initiative", attachment_url: "", attachment_name: "" });
  const submit = async (formEvent: React.FormEvent) => {
    formEvent.preventDefault();
    if (!item.title.trim()) return;
    const saved = await onSave("timeline", item);
    if (saved) setShowForm(false);
  };
  return <><div className="portal-hd"><div><h1>Church Timeline</h1><p>Chronological milestones and history.</p></div><button className="portal-btn p" onClick={() => setShowForm(!showForm)}><Plus size={16} /> Add Milestone</button></div>
    {showForm && <form className="portal-cd" onSubmit={submit} style={{ marginBottom: 18 }}><div className="portal-fi"><label>Title</label><input value={item.title} onChange={(event) => setItem({ ...item, title: event.target.value })} required /></div><div className="portal-fi"><label>Category</label><select value={item.category} onChange={(event) => setItem({ ...item, category: event.target.value })}><option>Establishment</option><option>Leadership</option><option>Building Project</option><option>Anniversary</option><option>Initiative</option><option>Special Programme</option></select></div><div className="portal-fi"><label>Event Date</label><input type="date" value={item.event_date} onChange={(event) => setItem({ ...item, event_date: event.target.value })} /></div><div className="portal-fi"><label>Description</label><textarea value={item.description} onChange={(event) => setItem({ ...item, description: event.target.value })} /></div><button className="portal-btn p" disabled={busy} type="submit">Save Milestone</button></form>}
    <div className="portal-cd">{records.length ? records.map((record: any) => <div key={record.id} className="portal-li"><span className="portal-a"><Clock3 size={16} /></span><div><strong>{record.title}</strong><small>{record.category} · {record.event_date}</small>{record.description && <p style={{ margin: "4px 0 0", color: "var(--mu)" }}>{record.description}</p>}</div></div>) : <div className="portal-emp"><h3>No timeline milestones</h3><p>Add the first milestone to begin the church timeline.</p></div>}</div></>;
}

function DocumentsView({ records, busy, onSave, onDelete }: any) {
  const [title, setTitle] = useState("");
  const [documentType, setDocumentType] = useState("Policy");
  const [department, setDepartment] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    if (!selectedFile) { setUploadError("Choose a document to upload."); return; }

    setUploadError("");
    const reader = new FileReader();
    reader.onload = async () => {
      const uploadResponse = await fetch("/api/church-memory/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl: String(reader.result || ""), fileName: selectedFile.name }),
      });
      const uploadJson = await uploadResponse.json();
      if (!uploadResponse.ok) { setUploadError(uploadJson.error || "Could not upload document."); return; }

      await onSave("documents", {
        title: title.trim(),
        document_type: documentType,
        department: department || null,
        file_name: uploadJson.fileName,
        storage_path: uploadJson.path,
        file_size: uploadJson.fileSize,
        mime_type: uploadJson.mimeType,
      });
      setTitle("");
      setDepartment("");
      setSelectedFile(null);
    };
    reader.readAsDataURL(selectedFile);
  };

  const openSignedFile = async (record: any, download: boolean) => {
    const response = await fetch(`/api/church-memory/upload?path=${encodeURIComponent(record.storage_path)}`);
    const result = await response.json();
    if (!response.ok) { setUploadError(result.error || "Could not open document."); return; }
    const link = document.createElement("a");
    link.href = result.signedUrl;
    if (download) link.download = record.file_name;
    else link.target = "_blank";
    link.click();
  };
  return <><div className="portal-hd"><div><h1>Knowledge Library</h1><p>Policies, constitution, SOPs, and leadership resources.</p></div></div><div className="portal-cd">
    <form onSubmit={submit} style={{ marginBottom: 14 }}>
      {uploadError && <div className="er" style={{ display: "block", marginBottom: 10 }}>{uploadError}</div>}
      <div className="portal-fi"><label>Document Title</label><input value={title} onChange={(event) => setTitle(event.target.value)} required /></div>
      <div className="portal-fi"><label>Document Type</label><select value={documentType} onChange={(event) => setDocumentType(event.target.value)}><option>Policy</option><option>Constitution</option><option>SOP</option><option>Department Guideline</option><option>Leadership Resource</option></select></div>
      <div className="portal-fi"><label>Department (optional)</label><input value={department} onChange={(event) => setDepartment(event.target.value)} placeholder="e.g. Media" /></div>
      <div className="portal-fi"><label>File (PDF, DOCX, XLSX, JPG or PNG; max 10MB)</label><input type="file" accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,image/jpeg,image/png" onChange={(event) => setSelectedFile(event.target.files?.[0] || null)} /></div>
      <button className="portal-btn p" disabled={busy} type="submit">{busy ? "Uploading..." : "Upload Document"}</button>
    </form>
    {records.length ? records.map((record: any) => <div key={record.id} className="portal-li"><span className="portal-a"><FileText size={16} /></span><div><strong>{record.title}</strong><small>{record.document_type} · {record.department || "Church-wide"} · {record.file_name}</small></div><div style={{ display: "flex", gap: 6, marginLeft: "auto" }}><button className="portal-btn sm" type="button" onClick={() => openSignedFile(record, false)}>Preview</button><button className="portal-btn sm" type="button" onClick={() => openSignedFile(record, true)}>Download</button><button className="portal-btn sm" type="button" disabled={busy} onClick={() => onDelete("documents", record.id)}>Delete</button></div></div>) : <div className="portal-emp"><h3>No documents</h3><p>Upload a document to create the library.</p></div>}
  </div></>;
}

function HandoversView({ records, busy, onSave, onUpdate, onDelete }: any) {
  const [showForm, setShowForm] = useState(false);
  const [handover, setHandover] = useState({ outgoing_leader_name: "", incoming_leader_name: "", department_or_role: "", outstanding_tasks: "", ongoing_projects: "", notes_and_recommendations: "", handover_date: new Date().toISOString().slice(0, 10), status: "Pending" });
  const submit = async (formEvent: React.FormEvent) => {
    formEvent.preventDefault();
    if (!handover.outgoing_leader_name.trim() || !handover.incoming_leader_name.trim() || !handover.department_or_role.trim()) return;
    const saved = await onSave("handovers", handover);
    if (saved) setShowForm(false);
  };
  return <><div className="portal-hd"><div><h1>Leadership Handover</h1><p>Structured role transitions and preserved leadership history.</p></div><button className="portal-btn p" onClick={() => setShowForm(!showForm)}><Plus size={16} /> Add Handover</button></div>{showForm && <form className="portal-cd" onSubmit={submit} style={{ marginBottom: 18 }}>
    <div className="portal-fi"><label>Outgoing Leader</label><input value={handover.outgoing_leader_name} onChange={(event) => setHandover({ ...handover, outgoing_leader_name: event.target.value })} required /></div>
    <div className="portal-fi"><label>Incoming Leader</label><input value={handover.incoming_leader_name} onChange={(event) => setHandover({ ...handover, incoming_leader_name: event.target.value })} required /></div>
    <div className="portal-fi"><label>Department or Role</label><input value={handover.department_or_role} onChange={(event) => setHandover({ ...handover, department_or_role: event.target.value })} required /></div>
    <div className="portal-fi"><label>Handover Date</label><input type="date" value={handover.handover_date} onChange={(event) => setHandover({ ...handover, handover_date: event.target.value })} /></div>
    <div className="portal-fi"><label>Outstanding Tasks</label><textarea value={handover.outstanding_tasks} onChange={(event) => setHandover({ ...handover, outstanding_tasks: event.target.value })} /></div>
    <div className="portal-fi"><label>Ongoing Projects</label><textarea value={handover.ongoing_projects} onChange={(event) => setHandover({ ...handover, ongoing_projects: event.target.value })} /></div>
    <div className="portal-fi"><label>Notes and Recommendations</label><textarea value={handover.notes_and_recommendations} onChange={(event) => setHandover({ ...handover, notes_and_recommendations: event.target.value })} /></div>
    <button className="portal-btn p" disabled={busy} type="submit">Save Handover</button>
  </form>}<div className="portal-cd">{records.length ? records.map((record: any) => <div key={record.id} className="portal-li"><span className="portal-a"><UsersRound size={16} /></span><div><strong>{record.department_or_role}</strong><small>{record.outgoing_leader_name} → {record.incoming_leader_name} · {record.handover_date}</small></div><select value={record.status} disabled={busy} onChange={(event) => void onUpdate("handovers", { id: record.id, status: event.target.value })}><option>Pending</option><option>In Progress</option><option>Completed</option></select><button className="portal-btn sm" type="button" disabled={busy} onClick={() => onDelete("handovers", record.id)}>Delete</button></div>) : <div className="portal-emp"><h3>No handovers recorded</h3><p>Preserve the first leadership transition here.</p></div>}</div></>;
}

function WeeklyReportView({ records }: any) {
  return <><div className="portal-hd"><div><h1>Saturday Weekly Report</h1><p>Every-Saturday church operations snapshot.</p></div></div><div className="portal-cd">{records.length ? records.map((report: any) => <div key={report.id} className="portal-li"><div><strong>{report.week_start} to {report.week_end}</strong><p style={{ margin: "4px 0 0", color: "var(--mu)" }}>Members: {report.report_data?.newMembers || 0} · Visitors: {report.report_data?.newVisitors || 0} · Attendance: {report.report_data?.attendanceCount || 0}</p><p style={{ margin: "4px 0 0", color: "var(--mu)" }}>Income: ₦{Number(report.report_data?.income || 0).toLocaleString("en-NG")} · Expenses: ₦{Number(report.report_data?.expenses || 0).toLocaleString("en-NG")}</p></div></div>) : <div className="portal-emp"><h3>No weekly reports yet</h3><p>The next scheduled report will appear here after Saturday at 6:00 PM WAT.</p></div>}</div></>;
}
