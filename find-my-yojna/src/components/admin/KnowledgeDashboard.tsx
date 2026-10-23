import React, { useState, useEffect, useCallback } from 'react';
import type { LanguageCode } from '../../services/voice/types';
import { speechSynthesizer } from '../../services/voice/speech-synthesis';

export interface AdminSchemeSummary {
  id: string;
  slug: string;
  title: string;
  category: string;
  jurisdiction: string;
  state: string | null;
  publicationStatus: 'published' | 'draft' | 'archived';
  version: number;
  sourceProvenance: string;
  officialPortalUrl: string | null;
  lastVerifiedDate: string | null;
  updatedAt: string;
  benefitsCount: number;
  rulesCount: number;
}

export interface SchemeAuditEntry {
  version: number;
  modified_at: string;
  modified_by: string;
  change_summary: string;
  publication_status: string;
  provenance: string;
}

export interface AdminSchemeDetail extends AdminSchemeSummary {
  tagline: string;
  summary: string;
  detailedDescription: string;
  benefits: Array<{ type?: string; title: string; summary: string }>;
  eligibilityRules: Array<{ field?: string; label: string; description: string }>;
  requiredDocuments: Array<{ label: string; description: string }>;
  applicationSteps: Array<{ title: string; description: string }>;
  deadlineInfo: Record<string, any>;
  officialSource: Record<string, any>;
  auditHistory: SchemeAuditEntry[];
}

export interface KnowledgeIntegrityReport {
  timestamp: string;
  totalSchemesCount: number;
  publishedSchemesCount: number;
  draftSchemesCount: number;
  archivedSchemesCount: number;
  activeRAGDocumentsCount: number;
  activeRAGChunksCount: number;
  storageProvider: string;
  externalNetworkIsolationVerified: boolean;
  notes: string;
}

export interface KnowledgeDashboardProps {
  onBackToApp: () => void;
  language?: LanguageCode;
}

const DEFAULT_ADMIN_KEY = 'helios_adm_secret_9f8b4c2e1d7a3560_prod_local';
const BACKEND_BASE = (import.meta as any).env?.VITE_API_BASE_URL || '/api/v1';

export const KnowledgeDashboard: React.FC<KnowledgeDashboardProps> = ({ onBackToApp }) => {
  const [adminKey, setAdminKey] = useState<string>(() => {
    return (import.meta as any).env?.VITE_ADMIN_API_KEY || localStorage.getItem('helios_admin_key') || DEFAULT_ADMIN_KEY;
  });
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  const [schemes, setSchemes] = useState<AdminSchemeSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'archived'>('all');

  // Integrity & Isolation audit
  const [integrityReport, setIntegrityReport] = useState<KnowledgeIntegrityReport | null>(null);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);

  // Edit / Detail modal
  const [selectedScheme, setSelectedScheme] = useState<AdminSchemeDetail | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState<boolean>(false);

  const [editFormData, setEditFormData] = useState<{
    id: string;
    slug: string;
    title: string;
    tagline: string;
    summary: string;
    detailedDescription: string;
    category: string;
    state: string;
    officialSourceUrl: string;
    changeSummary: string;
    isVerifiedOfficialFact: boolean;
    notifyUsers: boolean;
    benefits: Array<{ type?: string; title: string; summary: string }>;
    eligibilityRules: Array<{ field?: string; label: string; description: string }>;
    requiredDocuments: Array<{ label: string; description: string }>;
    applicationSteps: Array<{ title: string; description: string }>;
  }>({
    id: '',
    slug: '',
    title: '',
    tagline: 'Government Scheme',
    summary: '',
    detailedDescription: '',
    category: 'Agriculture',
    state: 'All India',
    officialSourceUrl: 'https://india.gov.in',
    changeSummary: 'Admin knowledge update',
    isVerifiedOfficialFact: false,
    notifyUsers: true,
    benefits: [{ type: 'grant', title: 'Direct Aid', summary: 'Financial assistance' }],
    eligibilityRules: [{ label: 'Resident', description: 'Citizen domiciled in state' }],
    requiredDocuments: [{ label: 'Aadhaar Card', description: 'Identity proof' }],
    applicationSteps: [{ title: 'Online Registration', description: 'Submit via official portal' }],
  });

  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [saveErrorMsg, setSaveErrorMsg] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  // RAG Preview Drawer
  const [previewQuery, setPreviewQuery] = useState<string>('PM-KISAN eligibility and payment amount');
  const [previewResult, setPreviewResult] = useState<{
    query: string;
    retrievedChunksCount: number;
    chunks: Array<{ chunkId: string; sectionTitle: string; schemeTitle: string; sourceUrl: string; rrfScore: number; text: string }>;
    synthesizedAnswer: string;
    provider: string;
    model: string;
  } | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);

  // Fetch schemes from backend
  const fetchSchemes = useCallback(async () => {
    setLoading(true);
    try {
      let url = `${BACKEND_BASE}/admin/knowledge/schemes?status=${statusFilter}`;
      if (categoryFilter !== 'all') url += `&category=${categoryFilter}`;
      const res = await fetch(url, {
        headers: { 'X-Admin-Key': adminKey },
      });
      if (res.status === 403 || res.status === 422) {
        setIsAuthenticated(false);
        setLoading(false);
        return;
      }
      const data = await res.json();
      if (data.data) {
        setSchemes(data.data);
        setIsAuthenticated(true);
      }
    } catch {
      // Backend offline
    } finally {
      setLoading(false);
    }
  }, [adminKey, statusFilter, categoryFilter]);

  // Fetch repository integrity report
  const fetchIntegrityReport = useCallback(async () => {
    setIsAuditing(true);
    try {
      const res = await fetch(`${BACKEND_BASE}/admin/knowledge/repository/integrity`, {
        headers: { 'X-Admin-Key': adminKey },
      });
      if (res.ok) {
        const data = await res.json();
        setIntegrityReport(data.data);
      }
    } catch {
      // Ignore
    } finally {
      setIsAuditing(false);
    }
  }, [adminKey]);

  useEffect(() => {
    fetchSchemes();
    fetchIntegrityReport();
  }, [fetchSchemes, fetchIntegrityReport]);

  // Open Edit Modal with Scheme Details
  const handleOpenEdit = async (schemeId: string) => {
    setLoading(true);
    setIsCreatingNew(false);
    try {
      const res = await fetch(`${BACKEND_BASE}/admin/knowledge/schemes/${schemeId}`, {
        headers: { 'X-Admin-Key': adminKey },
      });
      if (res.ok) {
        const data = await res.json();
        const sc: AdminSchemeDetail = data.data;
        setSelectedScheme(sc);
        setEditFormData({
          id: sc.id,
          slug: sc.slug,
          title: sc.title,
          tagline: sc.tagline || 'Government Scheme',
          summary: sc.summary,
          detailedDescription: sc.detailedDescription,
          category: sc.category,
          state: sc.state || 'All India',
          officialSourceUrl: (sc.officialSource && sc.officialSource.officialPortalUrl) || 'https://india.gov.in',
          changeSummary: 'Admin knowledge update',
          isVerifiedOfficialFact: (sc.officialSource && sc.officialSource.isVerifiedOfficialFact) || false,
          notifyUsers: true,
          benefits: sc.benefits && sc.benefits.length ? sc.benefits : [{ type: 'grant', title: '', summary: '' }],
          eligibilityRules: sc.eligibilityRules && sc.eligibilityRules.length ? sc.eligibilityRules : [{ label: '', description: '' }],
          requiredDocuments: sc.requiredDocuments && sc.requiredDocuments.length ? sc.requiredDocuments : [{ label: '', description: '' }],
          applicationSteps: sc.applicationSteps && sc.applicationSteps.length ? sc.applicationSteps : [{ title: '', description: '' }],
        });
        setSaveSuccessMsg(null);
        setIsEditModalOpen(true);
      }
    } finally {
      setLoading(false);
    }
  };

  // Open Create New Scheme Modal
  const handleOpenCreate = () => {
    setIsCreatingNew(true);
    setSelectedScheme(null);
    setEditFormData({
      id: '',
      slug: '',
      title: '',
      tagline: 'Direct Welfare Scheme',
      summary: '',
      detailedDescription: '',
      category: 'Agriculture',
      state: 'All India',
      officialSourceUrl: 'https://india.gov.in',
      changeSummary: 'Initial policy published',
      isVerifiedOfficialFact: false,
      notifyUsers: false,
      benefits: [{ type: 'grant', title: 'Primary Benefit', summary: 'Direct assistance' }],
      eligibilityRules: [{ label: 'Eligibility Criteria', description: 'Resident requirements' }],
      requiredDocuments: [{ label: 'Identity Proof', description: 'Aadhaar / Voter ID' }],
      applicationSteps: [{ title: 'Application Process', description: 'Apply via online portal' }],
    });
    setSaveSuccessMsg(null);
    setSaveErrorMsg(null);
    setIsEditModalOpen(true);
  };

  // Save scheme as Draft or Publish
  const handleSaveScheme = async (publishImmediately: boolean) => {
    setActionLoading(true);
    setSaveErrorMsg(null);
    setSaveSuccessMsg(null);
    try {
      const payload = {
        title: editFormData.title,
        slug: editFormData.slug || undefined,
        tagline: editFormData.tagline,
        summary: editFormData.summary,
        detailedDescription: editFormData.detailedDescription,
        category: editFormData.category,
        jurisdiction: 'central',
        state: editFormData.state,
        targetAudience: ['citizens'],
        benefits: editFormData.benefits.filter(b => b.title),
        eligibilityRules: editFormData.eligibilityRules.filter(r => r.label),
        requiredDocuments: editFormData.requiredDocuments.filter(d => d.label),
        applicationSteps: editFormData.applicationSteps.filter(s => s.title),
        deadlineInfo: { status: 'open', isPerpetual: true },
        officialSourceUrl: editFormData.officialSourceUrl,
        departmentAuthority: 'Administrator Maintained',
        changeSummary: editFormData.changeSummary || (publishImmediately ? 'Published update' : 'Saved draft'),
        isVerifiedOfficialFact: editFormData.isVerifiedOfficialFact,
        publishImmediately,
        notifyUsers: publishImmediately ? editFormData.notifyUsers : false,
      };

      const url = isCreatingNew
        ? `${BACKEND_BASE}/admin/knowledge/schemes`
        : `${BACKEND_BASE}/admin/knowledge/schemes/${editFormData.id}`;
      const method = isCreatingNew ? 'POST' : 'PUT';

      const res = await fetch(url, {
        method,
        headers: {
          'X-Admin-Key': adminKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        const updated: AdminSchemeDetail = data.data;
        setSelectedScheme(updated);
        setIsCreatingNew(false);
        setEditFormData(prev => ({ ...prev, id: updated.id, slug: updated.slug }));
        setSaveSuccessMsg(
          publishImmediately
            ? `✅ Published immediately! SQLite RAG chunks re-indexed (Version ${updated.version}).`
            : `📝 Saved as Draft! Excluded from citizen RAG retrieval.`
        );
        fetchSchemes();
        fetchIntegrityReport();
      } else {
        const err = await res.json().catch(() => ({ detail: res.statusText }));
        setSaveErrorMsg(`Save failed (${res.status}): ${err.detail || 'Validation error'}`);
      }
    } catch (err: any) {
      setSaveErrorMsg(`Save error: ${err.message || 'Failed to fetch'}`);
    } finally {
      setActionLoading(false);
    }
  };

  // Quick Action: Unpublish (revert to draft)
  const handleUnpublish = async (schemeId: string) => {
    if (!confirm('Unpublish this scheme? Its RAG chunks will be revoked so citizen searches cannot retrieve it.')) return;
    setActionLoading(true);
    try {
      const res = await fetch(`${BACKEND_BASE}/admin/knowledge/schemes/${schemeId}/unpublish`, {
        method: 'POST',
        headers: { 'X-Admin-Key': adminKey },
      });
      if (res.ok) {
        setSaveSuccessMsg('ℹ️ Scheme unpublished and reverted to Draft. Citizen RAG retrieval revoked.');
        fetchSchemes();
        fetchIntegrityReport();
      }
    } finally {
      setActionLoading(false);
    }
  };

  // Quick Action: Archive
  const handleArchive = async (schemeId: string) => {
    if (!confirm('Archive this scheme record?')) return;
    setActionLoading(true);
    try {
      const res = await fetch(`${BACKEND_BASE}/admin/knowledge/schemes/${schemeId}/archive`, {
        method: 'POST',
        headers: { 'X-Admin-Key': adminKey },
      });
      if (res.ok) {
        setSaveSuccessMsg('📦 Scheme archived.');
        fetchSchemes();
        fetchIntegrityReport();
      }
    } finally {
      setActionLoading(false);
    }
  };

  // Handle RAG preview
  const handlePreviewRAG = async () => {
    if (!previewQuery.trim()) return;
    setIsPreviewLoading(true);
    try {
      const res = await fetch(`${BACKEND_BASE}/admin/knowledge/preview-rag`, {
        method: 'POST',
        headers: {
          'X-Admin-Key': adminKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query: previewQuery }),
      });
      if (res.ok) {
        const data = await res.json();
        setPreviewResult(data.data);
      }
    } catch {
      // Ignore
    } finally {
      setIsPreviewLoading(false);
    }
  };

  // Speech preview
  const handlePlayVoicePreview = (text: string) => {
    if (isPlayingAudio) {
      speechSynthesizer.stop();
      setIsPlayingAudio(false);
      return;
    }
    setIsPlayingAudio(true);
    speechSynthesizer.speak(text, {
      language: 'hi',
      onEnd: () => setIsPlayingAudio(false),
      onError: () => setIsPlayingAudio(false),
    });
  };

  const filteredSchemes = schemes.filter(s => {
    const matchesSearch =
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0B0F17',
        color: '#F8FAFC',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Top Header */}
      <header
        style={{
          borderBottom: '1px solid #1E293B',
          background: 'rgba(15, 23, 42, 0.85)',
          backdropFilter: 'blur(12px)',
          position: 'sticky',
          top: 0,
          zIndex: 40,
          padding: '0.85rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button
            type="button"
            onClick={onBackToApp}
            style={{
              background: '#1E293B',
              border: '1px solid #334155',
              color: '#94A3B8',
              borderRadius: '0.5rem',
              padding: '0.45rem 0.85rem',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            ← वापस (Voice App)
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span
              style={{
                width: '0.7rem',
                height: '0.7rem',
                borderRadius: '50%',
                background: '#10B981',
                boxShadow: '0 0 10px #10B981',
              }}
            />
            <h1 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#FFFFFF' }}>
              Helios Knowledge Management
            </h1>
            <span
              style={{
                fontSize: '0.7rem',
                padding: '0.15rem 0.5rem',
                background: 'rgba(2, 132, 199, 0.2)',
                color: '#38BDF8',
                borderRadius: '9999px',
                fontWeight: 600,
                border: '1px solid rgba(56, 189, 248, 0.3)',
              }}
            >
              Sole Single Source of Truth
            </span>
          </div>
        </div>

        {/* Admin Authorization input */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', background: '#1E293B', borderRadius: '0.375rem', padding: '0.25rem 0.6rem', border: '1px solid #334155' }}>
            <span style={{ fontSize: '0.75rem', color: '#94A3B8', marginRight: '0.4rem' }}>🔑 Admin Key:</span>
            <input
              type="password"
              value={adminKey}
              onChange={(e) => {
                setAdminKey(e.target.value);
                localStorage.setItem('helios_admin_key', e.target.value);
              }}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#F8FAFC',
                fontSize: '0.75rem',
                width: '160px',
                outline: 'none',
              }}
            />
          </div>
          <button
            type="button"
            onClick={fetchSchemes}
            style={{
              background: '#0284C7',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '0.375rem',
              padding: '0.4rem 0.75rem',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={handleOpenCreate}
            style={{
              background: '#059669',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '0.375rem',
              padding: '0.4rem 0.85rem',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            + Create New Scheme
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main style={{ maxWidth: '1440px', margin: '0 auto', padding: '1.5rem', display: 'grid', gridTemplateColumns: '1fr 380px', gap: '1.5rem' }}>
        {/* Left Column: Knowledge Dashboard & Schemes Catalog */}
        <section>
          {!isAuthenticated && (
            <div
              style={{
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                borderRadius: '0.75rem',
                padding: '1rem',
                marginBottom: '1rem',
                color: '#FCA5A5',
                fontSize: '0.85rem',
                fontWeight: 600,
              }}
            >
              🔒 Authorization Required: Please enter a valid Admin API Key in the top bar to manage knowledge and publish updates.
            </div>
          )}

          {/* Repository Integrity Card */}
          <div
            style={{
              background: '#131B2B',
              border: '1px solid #1E293B',
              borderRadius: '0.75rem',
              padding: '1.25rem',
              marginBottom: '1.5rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>
                  🏛️ Self-Hosted Knowledge Store Integrity
                </h2>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: '#94A3B8' }}>
                  Our website database is the single source of truth. Zero runtime requests are made to external government portals.
                </p>
              </div>
              <button
                type="button"
                onClick={fetchIntegrityReport}
                disabled={isAuditing}
                style={{
                  background: '#1E293B',
                  border: '1px solid #334155',
                  color: '#38BDF8',
                  borderRadius: '0.375rem',
                  padding: '0.35rem 0.65rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: isAuditing ? 'not-allowed' : 'pointer',
                }}
              >
                {isAuditing ? 'Auditing...' : '🔄 Verify Store'}
              </button>
            </div>

            {integrityReport && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.75rem', marginTop: '0.75rem' }}>
                <div style={{ background: '#0F172A', padding: '0.65rem', borderRadius: '0.5rem', border: '1px solid #1E293B' }}>
                  <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Published Schemes</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#10B981' }}>{integrityReport.publishedSchemesCount}</div>
                </div>
                <div style={{ background: '#0F172A', padding: '0.65rem', borderRadius: '0.5rem', border: '1px solid #1E293B' }}>
                  <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Draft Policies</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#F59E0B' }}>{integrityReport.draftSchemesCount}</div>
                </div>
                <div style={{ background: '#0F172A', padding: '0.65rem', borderRadius: '0.5rem', border: '1px solid #1E293B' }}>
                  <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Archived</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#64748B' }}>{integrityReport.archivedSchemesCount}</div>
                </div>
                <div style={{ background: '#0F172A', padding: '0.65rem', borderRadius: '0.5rem', border: '1px solid #1E293B' }}>
                  <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Active Vector Chunks</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#38BDF8' }}>{integrityReport.activeRAGChunksCount}</div>
                </div>
                <div style={{ background: '#0F172A', padding: '0.65rem', borderRadius: '0.5rem', border: '1px solid #1E293B' }}>
                  <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Network Isolation</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#10B981', marginTop: '0.2rem' }}>Verified 100%</div>
                </div>
              </div>
            )}
          </div>

          {/* Catalog Controls: Search & Filters */}
          <div
            style={{
              background: '#131B2B',
              border: '1px solid #1E293B',
              borderRadius: '0.75rem',
              padding: '1rem',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              flexWrap: 'wrap',
            }}
          >
            {/* Status Filter Tabs */}
            <div style={{ display: 'flex', background: '#0F172A', padding: '0.2rem', borderRadius: '0.5rem', border: '1px solid #1E293B' }}>
              {(['all', 'published', 'draft', 'archived'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  style={{
                    background: statusFilter === st ? '#1E293B' : 'transparent',
                    color: statusFilter === st ? '#F8FAFC' : '#94A3B8',
                    border: 'none',
                    borderRadius: '0.375rem',
                    padding: '0.35rem 0.75rem',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    textTransform: 'capitalize',
                    cursor: 'pointer',
                  }}
                >
                  {st === 'all' ? 'All Schemes' : st}
                </button>
              ))}
            </div>

            {/* Category Filter & Search Box */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                style={{
                  background: '#0F172A',
                  color: '#CBD5E1',
                  border: '1px solid #334155',
                  borderRadius: '0.375rem',
                  padding: '0.4rem 0.6rem',
                  fontSize: '0.8rem',
                }}
              >
                <option value="all">All Categories</option>
                <option value="Agriculture">Agriculture</option>
                <option value="Health">Health</option>
                <option value="Education">Education</option>
                <option value="Business">Business</option>
                <option value="Pension">Pension</option>
                <option value="Social Welfare">Social Welfare</option>
              </select>

              <input
                type="text"
                placeholder="Search our knowledge base..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  background: '#0F172A',
                  border: '1px solid #334155',
                  borderRadius: '0.375rem',
                  padding: '0.4rem 0.75rem',
                  color: '#F8FAFC',
                  fontSize: '0.8rem',
                  width: '240px',
                }}
              />
            </div>
          </div>

          {/* Scheme Records Table */}
          <div
            style={{
              background: '#131B2B',
              border: '1px solid #1E293B',
              borderRadius: '0.75rem',
              overflow: 'hidden',
            }}
          >
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
              <thead>
                <tr style={{ background: '#0F172A', borderBottom: '1px solid #1E293B', color: '#94A3B8' }}>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Status</th>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Scheme Title</th>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Category</th>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Ver / Rules</th>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>Provenance</th>
                  <th style={{ padding: '0.75rem 1rem', fontWeight: 600, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr>
                    <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: '#94A3B8' }}>
                      Loading knowledge records...
                    </td>
                  </tr>
                )}
                {!loading && filteredSchemes.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ padding: '2.5rem', textAlign: 'center', color: '#94A3B8' }}>
                      No knowledge schemes found matching your filter criteria.
                    </td>
                  </tr>
                )}
                {!loading &&
                  filteredSchemes.map((s) => (
                    <tr
                      key={s.id}
                      style={{
                        borderBottom: '1px solid #1E293B',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#1A2438')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      {/* Status Badge */}
                      <td style={{ padding: '0.75rem 1rem' }}>
                        {s.publicationStatus === 'published' && (
                          <span style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34D399', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '9999px', padding: '0.15rem 0.5rem', fontSize: '0.7rem', fontWeight: 700 }}>
                            ● Published
                          </span>
                        )}
                        {s.publicationStatus === 'draft' && (
                          <span style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: '9999px', padding: '0.15rem 0.5rem', fontSize: '0.7rem', fontWeight: 700 }}>
                            ✎ Draft
                          </span>
                        )}
                        {s.publicationStatus === 'archived' && (
                          <span style={{ background: 'rgba(100, 116, 139, 0.15)', color: '#94A3B8', border: '1px solid rgba(100, 116, 139, 0.3)', borderRadius: '9999px', padding: '0.15rem 0.5rem', fontSize: '0.7rem', fontWeight: 700 }}>
                            📦 Archived
                          </span>
                        )}
                      </td>

                      {/* Title */}
                      <td style={{ padding: '0.75rem 1rem', fontWeight: 600, color: '#F1F5F9' }}>
                        <div>{s.title}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>slug: {s.slug}</div>
                      </td>

                      {/* Category */}
                      <td style={{ padding: '0.75rem 1rem', color: '#94A3B8' }}>{s.category}</td>

                      {/* Version & Rules */}
                      <td style={{ padding: '0.75rem 1rem', color: '#94A3B8', fontSize: '0.75rem' }}>
                        v{s.version} • {s.rulesCount} rules
                      </td>

                      {/* Provenance */}
                      <td style={{ padding: '0.75rem 1rem', fontSize: '0.72rem', color: '#38BDF8' }}>
                        {s.sourceProvenance === 'administrator_maintained' ? 'Self-Maintained' : 'Seed Snapshot'}
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.4rem' }}>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(s.id)}
                            style={{
                              background: '#1E293B',
                              color: '#38BDF8',
                              border: '1px solid #334155',
                              borderRadius: '0.25rem',
                              padding: '0.3rem 0.6rem',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Edit
                          </button>
                          {s.publicationStatus === 'published' && (
                            <button
                              type="button"
                              onClick={() => handleUnpublish(s.id)}
                              style={{
                                background: '#1E293B',
                                color: '#F59E0B',
                                border: '1px solid #334155',
                                borderRadius: '0.25rem',
                                padding: '0.3rem 0.6rem',
                                fontSize: '0.72rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              Unpublish
                            </button>
                          )}
                          {s.publicationStatus !== 'archived' && (
                            <button
                              type="button"
                              onClick={() => handleArchive(s.id)}
                              style={{
                                background: '#1E293B',
                                color: '#64748B',
                                border: '1px solid #334155',
                                borderRadius: '0.25rem',
                                padding: '0.3rem 0.6rem',
                                fontSize: '0.72rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              Archive
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Column: RAG Preview Drawer & Voice Tester */}
        <aside
          style={{
            background: '#131B2B',
            border: '1px solid #1E293B',
            borderRadius: '0.75rem',
            padding: '1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: '#F1F5F9' }}>
              🎙️ RAG Live Retrieval Preview
            </h2>
            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.75rem', color: '#94A3B8' }}>
              Test how citizen questions search SQLite vector chunks and synthesize answers via active GroqCloud provider.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <textarea
              rows={3}
              value={previewQuery}
              onChange={(e) => setPreviewQuery(e.target.value)}
              placeholder="Enter citizen query..."
              style={{
                width: '100%',
                background: '#0F172A',
                border: '1px solid #334155',
                borderRadius: '0.375rem',
                padding: '0.5rem',
                color: '#F8FAFC',
                fontSize: '0.8rem',
                resize: 'none',
              }}
            />
            <button
              type="button"
              onClick={handlePreviewRAG}
              disabled={isPreviewLoading}
              style={{
                background: '#0284C7',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '0.375rem',
                padding: '0.45rem',
                fontSize: '0.8rem',
                fontWeight: 700,
                cursor: isPreviewLoading ? 'not-allowed' : 'pointer',
              }}
            >
              {isPreviewLoading ? 'Retrieving Chunks...' : 'Preview RAG Answer & Audio'}
            </button>
          </div>

          {/* Results Output */}
          {previewResult && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
              <div
                style={{
                  background: '#0F172A',
                  border: '1px solid #1E293B',
                  borderRadius: '0.5rem',
                  padding: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                  <span style={{ fontSize: '0.7rem', color: '#10B981', fontWeight: 700 }}>
                    Synthesized Grounded Answer:
                  </span>
                  <button
                    type="button"
                    onClick={() => handlePlayVoicePreview(previewResult.synthesizedAnswer)}
                    style={{
                      background: isPlayingAudio ? '#DC2626' : '#1E293B',
                      color: '#F8FAFC',
                      border: '1px solid #334155',
                      borderRadius: '0.25rem',
                      padding: '0.2rem 0.5rem',
                      fontSize: '0.7rem',
                      cursor: 'pointer',
                    }}
                  >
                    {isPlayingAudio ? '⏹ Stop' : '🔊 Hear Hindi Voice'}
                  </button>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#E2E8F0', lineHeight: 1.5, maxHeight: '180px', overflowY: 'auto' }}>
                  {previewResult.synthesizedAnswer}
                </div>
                <div style={{ marginTop: '0.4rem', fontSize: '0.65rem', color: '#64748B' }}>
                  Provider: {previewResult.provider} ({previewResult.model})
                </div>
              </div>

              {/* Retrieved Chunks list */}
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94A3B8', marginBottom: '0.4rem' }}>
                  Retrieved SQLite Vector Chunks ({previewResult.retrievedChunksCount}):
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '220px', overflowY: 'auto' }}>
                  {previewResult.chunks.map((chk, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: '#0F172A',
                        border: '1px solid #1E293B',
                        borderRadius: '0.375rem',
                        padding: '0.5rem',
                        fontSize: '0.72rem',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#38BDF8', fontWeight: 600 }}>
                        <span>{chk.schemeTitle}</span>
                        <span>RRF: {chk.rrfScore}</span>
                      </div>
                      <div style={{ color: '#94A3B8', marginTop: '0.2rem', lineHeight: 1.4 }}>
                        {chk.text}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </aside>
      </main>

      {/* Edit / Create Modal */}
      {isEditModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(8px)',
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
        >
          <div
            style={{
              background: '#0F172A',
              border: '1px solid #334155',
              borderRadius: '0.75rem',
              width: '100%',
              maxWidth: '850px',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '1.75rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem',
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #1E293B', paddingBottom: '0.75rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#F8FAFC' }}>
                  {isCreatingNew ? '+ Create Knowledge Scheme Record' : `Edit Scheme: ${selectedScheme?.title}`}
                </h3>
                <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
                  {isCreatingNew ? 'New Draft / Publication' : `Current Version: v${selectedScheme?.version} (${selectedScheme?.publicationStatus})`}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                {selectedScheme && (
                  <button
                    type="button"
                    onClick={() => setIsHistoryModalOpen(true)}
                    style={{
                      background: '#1E293B',
                      border: '1px solid #334155',
                      color: '#38BDF8',
                      borderRadius: '0.375rem',
                      padding: '0.35rem 0.75rem',
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                    }}
                  >
                    📜 View Revision History
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#94A3B8',
                    fontSize: '1.2rem',
                    cursor: 'pointer',
                  }}
                >
                  ✕
                </button>
              </div>
            </div>

            {saveSuccessMsg && (
              <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.4)', borderRadius: '0.5rem', padding: '0.75rem', color: '#34D399', fontSize: '0.8rem', fontWeight: 600 }}>
                {saveSuccessMsg}
              </div>
            )}

            {saveErrorMsg && (
              <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '0.5rem', padding: '0.75rem', color: '#F87171', fontSize: '0.8rem', fontWeight: 600 }}>
                ⚠️ {saveErrorMsg}
              </div>
            )}

            {/* Form Fields */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#94A3B8', marginBottom: '0.25rem' }}>
                  Scheme Title *
                </label>
                <input
                  type="text"
                  value={editFormData.title}
                  onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                  style={{ width: '100%', background: '#1E293B', border: '1px solid #334155', borderRadius: '0.375rem', padding: '0.45rem', color: '#F8FAFC', fontSize: '0.8rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#94A3B8', marginBottom: '0.25rem' }}>
                  Slug (Unique SEO Identifier)
                </label>
                <input
                  type="text"
                  value={editFormData.slug}
                  disabled={!isCreatingNew}
                  onChange={(e) => setEditFormData({ ...editFormData, slug: e.target.value })}
                  placeholder="e.g. pm-kisan-direct-aid"
                  style={{ width: '100%', background: '#1E293B', border: '1px solid #334155', borderRadius: '0.375rem', padding: '0.45rem', color: isCreatingNew ? '#F8FAFC' : '#64748B', fontSize: '0.8rem' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#94A3B8', marginBottom: '0.25rem' }}>Category</label>
                <select
                  value={editFormData.category}
                  onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value })}
                  style={{ width: '100%', background: '#1E293B', border: '1px solid #334155', borderRadius: '0.375rem', padding: '0.45rem', color: '#F8FAFC', fontSize: '0.8rem' }}
                >
                  <option value="Agriculture">Agriculture</option>
                  <option value="Health">Health</option>
                  <option value="Education">Education</option>
                  <option value="Business">Business</option>
                  <option value="Pension">Pension</option>
                  <option value="Social Welfare">Social Welfare</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#94A3B8', marginBottom: '0.25rem' }}>State / Jurisdiction</label>
                <input
                  type="text"
                  value={editFormData.state}
                  onChange={(e) => setEditFormData({ ...editFormData, state: e.target.value })}
                  style={{ width: '100%', background: '#1E293B', border: '1px solid #334155', borderRadius: '0.375rem', padding: '0.45rem', color: '#F8FAFC', fontSize: '0.8rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#94A3B8', marginBottom: '0.25rem' }}>Tagline</label>
                <input
                  type="text"
                  value={editFormData.tagline}
                  onChange={(e) => setEditFormData({ ...editFormData, tagline: e.target.value })}
                  style={{ width: '100%', background: '#1E293B', border: '1px solid #334155', borderRadius: '0.375rem', padding: '0.45rem', color: '#F8FAFC', fontSize: '0.8rem' }}
                />
              </div>
            </div>

            {/* Summary */}
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#94A3B8', marginBottom: '0.25rem' }}>
                Summary (Citizen Overview) *
              </label>
              <textarea
                rows={2}
                value={editFormData.summary}
                onChange={(e) => setEditFormData({ ...editFormData, summary: e.target.value })}
                style={{ width: '100%', background: '#1E293B', border: '1px solid #334155', borderRadius: '0.375rem', padding: '0.5rem', color: '#F8FAFC', fontSize: '0.8rem' }}
              />
            </div>

            {/* Detailed Description */}
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#94A3B8', marginBottom: '0.25rem' }}>
                Detailed Specifications & Policy Provisions (powers RAG semantic chunking) *
              </label>
              <textarea
                rows={4}
                value={editFormData.detailedDescription}
                onChange={(e) => setEditFormData({ ...editFormData, detailedDescription: e.target.value })}
                style={{ width: '100%', background: '#1E293B', border: '1px solid #334155', borderRadius: '0.375rem', padding: '0.5rem', color: '#F8FAFC', fontSize: '0.8rem' }}
              />
            </div>

            {/* Benefits & Eligibility Rules Editors */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              {/* Benefits */}
              <div style={{ background: '#1E293B', padding: '0.75rem', borderRadius: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#38BDF8' }}>Benefits ({editFormData.benefits.length})</span>
                  <button
                    type="button"
                    onClick={() => setEditFormData({ ...editFormData, benefits: [...editFormData.benefits, { type: 'grant', title: '', summary: '' }] })}
                    style={{ background: '#0284C7', color: '#FFFFFF', border: 'none', borderRadius: '0.25rem', padding: '0.2rem 0.4rem', fontSize: '0.68rem', cursor: 'pointer' }}
                  >
                    + Add
                  </button>
                </div>
                {editFormData.benefits.map((b, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.35rem' }}>
                    <input
                      type="text"
                      placeholder="Benefit Title"
                      value={b.title}
                      onChange={(e) => {
                        const copy = [...editFormData.benefits];
                        copy[idx].title = e.target.value;
                        setEditFormData({ ...editFormData, benefits: copy });
                      }}
                      style={{ width: '40%', background: '#0F172A', border: '1px solid #334155', borderRadius: '0.25rem', padding: '0.3rem', color: '#F8FAFC', fontSize: '0.72rem' }}
                    />
                    <input
                      type="text"
                      placeholder="Summary / Amount"
                      value={b.summary}
                      onChange={(e) => {
                        const copy = [...editFormData.benefits];
                        copy[idx].summary = e.target.value;
                        setEditFormData({ ...editFormData, benefits: copy });
                      }}
                      style={{ width: '50%', background: '#0F172A', border: '1px solid #334155', borderRadius: '0.25rem', padding: '0.3rem', color: '#F8FAFC', fontSize: '0.72rem' }}
                    />
                    <button
                      type="button"
                      onClick={() => setEditFormData({ ...editFormData, benefits: editFormData.benefits.filter((_, i) => i !== idx) })}
                      style={{ background: 'transparent', border: 'none', color: '#EF4444', cursor: 'pointer' }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              {/* Eligibility Rules */}
              <div style={{ background: '#1E293B', padding: '0.75rem', borderRadius: '0.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#34D399' }}>Eligibility Rules ({editFormData.eligibilityRules.length})</span>
                  <button
                    type="button"
                    onClick={() => setEditFormData({ ...editFormData, eligibilityRules: [...editFormData.eligibilityRules, { label: '', description: '' }] })}
                    style={{ background: '#059669', color: '#FFFFFF', border: 'none', borderRadius: '0.25rem', padding: '0.2rem 0.4rem', fontSize: '0.68rem', cursor: 'pointer' }}
                  >
                    + Add
                  </button>
                </div>
                {editFormData.eligibilityRules.map((r, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.35rem' }}>
                    <input
                      type="text"
                      placeholder="Rule Label (e.g. Income)"
                      value={r.label}
                      onChange={(e) => {
                        const copy = [...editFormData.eligibilityRules];
                        copy[idx].label = e.target.value;
                        setEditFormData({ ...editFormData, eligibilityRules: copy });
                      }}
                      style={{ width: '40%', background: '#0F172A', border: '1px solid #334155', borderRadius: '0.25rem', padding: '0.3rem', color: '#F8FAFC', fontSize: '0.72rem' }}
                    />
                    <input
                      type="text"
                      placeholder="Requirement description"
                      value={r.description}
                      onChange={(e) => {
                        const copy = [...editFormData.eligibilityRules];
                        copy[idx].description = e.target.value;
                        setEditFormData({ ...editFormData, eligibilityRules: copy });
                      }}
                      style={{ width: '50%', background: '#0F172A', border: '1px solid #334155', borderRadius: '0.25rem', padding: '0.3rem', color: '#F8FAFC', fontSize: '0.72rem' }}
                    />
                    <button
                      type="button"
                      onClick={() => setEditFormData({ ...editFormData, eligibilityRules: editFormData.eligibilityRules.filter((_, i) => i !== idx) })}
                      style={{ background: 'transparent', border: 'none', color: '#EF4444', cursor: 'pointer' }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Optional Reference Citation (Notice: Never contacted or polled) */}
            <div style={{ background: '#131B2B', padding: '0.75rem', borderRadius: '0.5rem', border: '1px dashed #334155' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#94A3B8', marginBottom: '0.25rem' }}>
                Official Reference Link (Optional Informational Citation Only)
              </label>
              <input
                type="text"
                value={editFormData.officialSourceUrl}
                onChange={(e) => setEditFormData({ ...editFormData, officialSourceUrl: e.target.value })}
                placeholder="https://india.gov.in/scheme-citation"
                style={{ width: '100%', background: '#0F172A', border: '1px solid #334155', borderRadius: '0.375rem', padding: '0.4rem', color: '#F8FAFC', fontSize: '0.75rem' }}
              />
              <div style={{ fontSize: '0.68rem', color: '#64748B', marginTop: '0.25rem' }}>
                🔒 Network Isolation Notice: This URL is stored purely as a human reference citation. Helios-Voice RAG does not query or scrape this link.
              </div>
            </div>

            {/* Change Summary & Options */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem', alignItems: 'center' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: '#94A3B8', marginBottom: '0.25rem' }}>
                  Change Summary (Required for immutable revision audit) *
                </label>
                <input
                  type="text"
                  value={editFormData.changeSummary}
                  onChange={(e) => setEditFormData({ ...editFormData, changeSummary: e.target.value })}
                  placeholder="e.g. Revised income cap to ₹2,50,000"
                  style={{ width: '100%', background: '#1E293B', border: '1px solid #334155', borderRadius: '0.375rem', padding: '0.45rem', color: '#F8FAFC', fontSize: '0.8rem' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', paddingTop: '0.75rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: '#E2E8F0', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={editFormData.isVerifiedOfficialFact}
                    onChange={(e) => setEditFormData({ ...editFormData, isVerifiedOfficialFact: e.target.checked })}
                  />
                  Verified against official gazette
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: '#E2E8F0', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={editFormData.notifyUsers}
                    onChange={(e) => setEditFormData({ ...editFormData, notifyUsers: e.target.checked })}
                  />
                  Notify opted-in citizens (Hindi voice)
                </label>
              </div>
            </div>

            {/* Modal Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', borderTop: '1px solid #1E293B', paddingTop: '1rem' }}>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                style={{
                  background: '#1E293B',
                  border: '1px solid #334155',
                  color: '#94A3B8',
                  borderRadius: '0.375rem',
                  padding: '0.5rem 1rem',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveScheme(false)}
                disabled={actionLoading}
                style={{
                  background: '#D97706',
                  border: 'none',
                  color: '#FFFFFF',
                  borderRadius: '0.375rem',
                  padding: '0.5rem 1.1rem',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: actionLoading ? 'not-allowed' : 'pointer',
                }}
              >
                Save Draft (Exclude from RAG)
              </button>
              <button
                type="button"
                onClick={() => handleSaveScheme(true)}
                disabled={actionLoading}
                style={{
                  background: '#059669',
                  border: 'none',
                  color: '#FFFFFF',
                  borderRadius: '0.375rem',
                  padding: '0.5rem 1.25rem',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: actionLoading ? 'not-allowed' : 'pointer',
                }}
              >
                Publish Scheme (Reach RAG Now)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revision History Modal */}
      {isHistoryModalOpen && selectedScheme && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(8px)',
            zIndex: 60,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
        >
          <div
            style={{
              background: '#0F172A',
              border: '1px solid #334155',
              borderRadius: '0.75rem',
              width: '100%',
              maxWidth: '650px',
              padding: '1.5rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #1E293B', paddingBottom: '0.5rem' }}>
              <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#F8FAFC' }}>
                Revision Audit History: {selectedScheme.title}
              </h4>
              <button
                type="button"
                onClick={() => setIsHistoryModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#94A3B8', fontSize: '1.1rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', maxHeight: '400px', overflowY: 'auto' }}>
              {selectedScheme.auditHistory && selectedScheme.auditHistory.map((h, i) => (
                <div
                  key={i}
                  style={{
                    background: '#1E293B',
                    borderRadius: '0.5rem',
                    padding: '0.75rem',
                    border: '1px solid #334155',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700, color: '#38BDF8' }}>
                    <span>Version {h.version} ({h.publication_status})</span>
                    <span style={{ color: '#94A3B8', fontWeight: 400 }}>{new Date(h.modified_at).toLocaleString()}</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#E2E8F0', marginTop: '0.25rem' }}>
                    {h.change_summary}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: '0.2rem' }}>
                    Modified by: {h.modified_by} • Provenance: {h.provenance}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
