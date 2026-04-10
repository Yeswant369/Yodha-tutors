import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../hooks/useAuth';
import { db } from '../firebase';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, addDoc } from 'firebase/firestore';
import { Trash2, ChevronRight, Search, Shield, Users, BookOpen, CalendarDays, CheckSquare, CreditCard, FileText, X } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

type Tab = 'users' | 'tuitions' | 'applications' | 'attendance' | 'fees' | 'blogs';

const NAV_ITEMS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'users', label: 'Users', icon: Users },
  { id: 'tuitions', label: 'Tuitions', icon: BookOpen },
  { id: 'applications', label: 'Applications', icon: CalendarDays },
  { id: 'attendance', label: 'Attendance', icon: CheckSquare },
  { id: 'fees', label: 'Fees', icon: CreditCard },
  { id: 'blogs', label: 'Blog Posts', icon: FileText },
];

export default function AdminPortal() {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [tuitions, setTuitions] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [blogs, setBlogs] = useState<any[]>([]);
  const [newBlog, setNewBlog] = useState({ title: '', content: '', image: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.role !== 'admin') return;
    const unsubs = [
      onSnapshot(collection(db, 'users'), (s) => setUsers(s.docs.map(d => ({ id: d.id, ...d.data() })))),
      onSnapshot(collection(db, 'tuitions'), (s) => setTuitions(s.docs.map(d => ({ id: d.id, ...d.data() })))),
      onSnapshot(collection(db, 'applications'), (s) => setApplications(s.docs.map(d => ({ id: d.id, ...d.data() })))),
      onSnapshot(collection(db, 'attendance'), (s) => { setAttendance(s.docs.map(d => ({ id: d.id, ...d.data() }))); setLoading(false); }),
      onSnapshot(collection(db, 'blogs'), (s) => setBlogs(s.docs.map(d => ({ id: d.id, ...d.data() })))),
    ];
    return () => unsubs.forEach(u => u());
  }, [profile]);

  const handleDelete = async (collectionName: string, id: string) => {
    try {
      await deleteDoc(doc(db, collectionName, id));
      toast.success('Record deleted');
    } catch {
      toast.error('Delete failed');
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await updateDoc(doc(db, 'users', userId), { role: newRole });
      toast.success('Role updated');
    } catch {
      toast.error('Update failed');
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setNewBlog(prev => ({ ...prev, image: canvas.toDataURL('image/jpeg', 0.7) }));
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handlePostBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlog.title || !newBlog.content) return;
    try {
      await addDoc(collection(db, 'blogs'), {
        ...newBlog,
        authorId: profile?.uid,
        authorName: profile?.displayName || 'Admin',
        createdAt: new Date().toISOString(),
      });
      setNewBlog({ title: '', content: '', image: '' });
      toast.success('Post published');
    } catch {
      toast.error('Failed to publish');
    }
  };

  const seedData = async () => {
    const programs = [
      { subject: 'M.Com Computer Applications', grade: 'Post Graduate', board: 'University', location: 'Vijayawada', fees: 3500, description: 'Comprehensive coaching for M.Com Computer Applications. Includes Cost and Account Management, Financial Accounting, Business Accounting Software, Internet and Web Designing, and Banking Law & Theory.' },
      { subject: 'M.Com Statistics', grade: 'Post Graduate', board: 'University', location: 'Vijayawada', fees: 4000, description: 'Advanced Statistics coaching (I-XII). Covers Testing of Hypothesis, Mathematical Economics, Univariate Distributions, Econometrics Methods, and National Income.' },
      { subject: 'M.Com Economic Analysis', grade: 'Post Graduate', board: 'University', location: 'Vijayawada', fees: 3800, description: 'Specialized Economic Analysis tuition. Subjects include Organizational Behaviour, Financial Management, Managerial Economics, Corporate Finance, and Strategic Management.' },
      { subject: 'High School Mathematics', grade: '10th Grade', board: 'CBSE', location: 'Hyderabad', fees: 2000, description: 'Expert guidance for 10th Grade CBSE Mathematics. Focus on board exam preparation, problem-solving techniques, and conceptual clarity.' },
      { subject: 'Physics & Chemistry', grade: '12th Grade', board: 'State Board', location: 'Vizag', fees: 2500, description: 'Intensive coaching for Intermediate Physics and Chemistry. Includes practical theory, numericals, and competitive exam basics (JEE/NEET).' },
      { subject: 'Spoken English & Communication', grade: 'All Ages', board: 'General', location: 'Online', fees: 1500, description: 'Improve your English fluency, vocabulary, and public speaking skills. Interactive sessions with native-level speakers.' },
      { subject: 'Python Programming for Beginners', grade: 'Undergraduate', board: 'University', location: 'Online', fees: 3000, description: 'Learn Python from scratch. Covers data structures, algorithms, web scraping, and basic machine learning concepts.' },
    ];
    try {
      for (const p of programs) {
        await addDoc(collection(db, 'tuitions'), { ...p, ownerId: profile?.uid, status: 'active', createdAt: new Date().toISOString() });
      }
      toast.success('Database seeded');
    } catch {
      toast.error('Seed failed');
    }
  };

  // --- Filtered data per tab ---
  const q = searchQuery.toLowerCase();

  const filteredUsers = useMemo(() => users.filter(u =>
    !q || u.displayName?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q) || u.role?.toLowerCase().includes(q)
  ), [users, q]);

  const filteredTuitions = useMemo(() => tuitions.filter(t =>
    !q || t.subject?.toLowerCase().includes(q) || t.location?.toLowerCase().includes(q) || t.grade?.toLowerCase().includes(q)
  ), [tuitions, q]);

  const filteredApplications = useMemo(() => applications.filter(a =>
    !q || a.studentName?.toLowerCase().includes(q) || a.status?.toLowerCase().includes(q)
  ), [applications, q]);

  const filteredAttendance = useMemo(() =>
    [...attendance]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .filter(r => !q || r.studentName?.toLowerCase().includes(q) || r.status?.toLowerCase().includes(q))
  , [attendance, q]);

  const filteredFees = useMemo(() => applications.filter(a =>
    a.status === 'accepted' && (!q || a.studentName?.toLowerCase().includes(q))
  ), [applications, q]);

  const filteredBlogs = useMemo(() =>
    [...blogs]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter(b => !q || b.title?.toLowerCase().includes(q) || b.authorName?.toLowerCase().includes(q))
  , [blogs, q]);

  if (profile?.role !== 'admin') {
    return (
      <div className="admin-denied">
        <Shield size={32} />
        <p>Access restricted to administrators.</p>
      </div>
    );
  }

  const currentCount = {
    users: filteredUsers.length,
    tuitions: filteredTuitions.length,
    applications: filteredApplications.length,
    attendance: filteredAttendance.length,
    fees: filteredFees.length,
    blogs: filteredBlogs.length,
  }[activeTab];

  return (
    <div className="admin-shell">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-header">
          <div className="admin-brand-icon">
            <Shield size={16} />
          </div>
          <div>
            <div className="admin-brand-title">Admin Portal</div>
            <div className="admin-brand-sub">System Management</div>
          </div>
        </div>

        <nav className="admin-nav">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`admin-nav-item ${activeTab === id ? 'active' : ''}`}
              onClick={() => { setActiveTab(id); setSearchQuery(''); }}
            >
              <Icon size={15} />
              <span>{label}</span>
              {activeTab === id && <ChevronRight size={13} className="admin-nav-arrow" />}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <button className="admin-seed-btn" onClick={seedData}>
            Seed Tuition Data
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="admin-main">
        {/* Top bar */}
        <div className="admin-topbar">
          <div className="admin-topbar-left">
            <h1 className="admin-page-title">
              {NAV_ITEMS.find(n => n.id === activeTab)?.label}
            </h1>
            <span className="admin-record-count">{currentCount} records</span>
          </div>
          <div className="admin-search-wrap">
            <Search size={14} className="admin-search-icon" />
            <input
              type="text"
              className="admin-search-input"
              placeholder={`Search ${NAV_ITEMS.find(n => n.id === activeTab)?.label?.toLowerCase()}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button className="admin-search-clear" onClick={() => setSearchQuery('')}>
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* --- Users --- */}
        {activeTab === 'users' && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 && (
                  <tr><td colSpan={4} className="admin-empty">No users found.</td></tr>
                )}
                {filteredUsers.map(u => (
                  <tr key={u.id}>
                    <td className="admin-td-primary">{u.displayName || '—'}</td>
                    <td className="admin-td-muted">{u.email}</td>
                    <td>
                      <span className={`admin-role-badge role-${u.role}`}>{u.role}</span>
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <button
                          className="admin-action-btn"
                          onClick={() => handleRoleChange(u.id, u.role === 'owner' ? 'student' : 'owner')}
                        >
                          Toggle Role
                        </button>
                        <button
                          className="admin-action-btn danger"
                          onClick={() => handleDelete('users', u.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* --- Tuitions --- */}
        {activeTab === 'tuitions' && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Grade</th>
                  <th>Board</th>
                  <th>Location</th>
                  <th>Fee</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filteredTuitions.length === 0 && (
                  <tr><td colSpan={6} className="admin-empty">No tuitions found.</td></tr>
                )}
                {filteredTuitions.map(t => (
                  <tr key={t.id}>
                    <td className="admin-td-primary">{t.subject}</td>
                    <td className="admin-td-muted">{t.grade}</td>
                    <td className="admin-td-muted">{t.board}</td>
                    <td className="admin-td-muted">{t.location}</td>
                    <td className="admin-td-accent">₹{t.fees}</td>
                    <td>
                      <button className="admin-action-btn danger" onClick={() => handleDelete('tuitions', t.id)}>
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* --- Applications --- */}
        {activeTab === 'applications' && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Subject</th>
                  <th>Phone</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredApplications.length === 0 && (
                  <tr><td colSpan={5} className="admin-empty">No applications found.</td></tr>
                )}
                {filteredApplications.map(a => (
                  <tr key={a.id}>
                    <td className="admin-td-primary">{a.studentName}</td>
                    <td className="admin-td-muted">
                      {a.type === 'blog_enquiry'
                        ? a.blogTitle
                        : tuitions.find(t => t.id === a.adId)?.subject || '—'}
                    </td>
                    <td className="admin-td-muted">{a.phone || '—'}</td>
                    <td className="admin-td-muted">{new Date(a.createdAt).toLocaleDateString()}</td>
                    <td>
                      <span className={`admin-status-badge status-${a.status}`}>{a.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* --- Attendance --- */}
        {activeTab === 'attendance' && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Subject</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredAttendance.length === 0 && (
                  <tr><td colSpan={4} className="admin-empty">No attendance records found.</td></tr>
                )}
                {filteredAttendance.map(r => (
                  <tr key={r.id}>
                    <td className="admin-td-primary">{r.studentName}</td>
                    <td className="admin-td-muted">{tuitions.find(t => t.id === r.adId)?.subject || '—'}</td>
                    <td className="admin-td-muted">{r.date}</td>
                    <td>
                      <span className={`admin-attend-badge ${r.status}`}>{r.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* --- Fees --- */}
        {activeTab === 'fees' && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Subject</th>
                  <th>Monthly Fee</th>
                  <th>Enrollment</th>
                </tr>
              </thead>
              <tbody>
                {filteredFees.length === 0 && (
                  <tr><td colSpan={4} className="admin-empty">No active enrollments.</td></tr>
                )}
                {filteredFees.map(a => (
                  <tr key={a.id}>
                    <td className="admin-td-primary">{a.studentName}</td>
                    <td className="admin-td-muted">{tuitions.find(t => t.id === a.adId)?.subject || '—'}</td>
                    <td className="admin-td-accent">₹{tuitions.find(t => t.id === a.adId)?.fees || '—'}</td>
                    <td><span className="admin-status-badge status-accepted">Active</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* --- Blogs --- */}
        {activeTab === 'blogs' && (
          <div className="admin-blogs-wrap">
            <form onSubmit={handlePostBlog} className="admin-blog-form">
              <div className="admin-form-header">New Post</div>
              <div className="admin-form-field">
                <label>Title</label>
                <input
                  type="text"
                  value={newBlog.title}
                  onChange={e => setNewBlog(p => ({ ...p, title: e.target.value }))}
                  placeholder="Post title"
                  className="admin-form-input"
                  required
                />
              </div>
              <div className="admin-form-field">
                <label>Content</label>
                <textarea
                  value={newBlog.content}
                  onChange={e => setNewBlog(p => ({ ...p, content: e.target.value }))}
                  placeholder="Write your update..."
                  className="admin-form-textarea"
                  required
                />
              </div>
              <div className="admin-form-field">
                <label>Attach Image (optional)</label>
                <input type="file" accept="image/*" onChange={handleImageChange} className="admin-form-file" />
                {newBlog.image && (
                  <div className="admin-img-preview">
                    <img src={newBlog.image} alt="Preview" />
                  </div>
                )}
              </div>
              <button type="submit" className="admin-publish-btn">Publish Post</button>
            </form>

            <div className="admin-blog-list">
              <div className="admin-blog-list-header">Recent Posts</div>
              {filteredBlogs.length === 0 && (
                <div className="admin-empty" style={{ padding: '24px 0' }}>No posts yet.</div>
              )}
              {filteredBlogs.map(blog => (
                <div key={blog.id} className="admin-blog-item">
                  {blog.image && (
                    <div className="admin-blog-thumb">
                      <img src={blog.image} alt={blog.title} />
                    </div>
                  )}
                  <div className="admin-blog-meta">
                    <div className="admin-blog-title">{blog.title}</div>
                    <div className="admin-blog-byline">
                      {blog.authorName} &middot; {new Date(blog.createdAt).toLocaleDateString()}
                    </div>
                    <p className="admin-blog-excerpt">{blog.content}</p>
                  </div>
                  <button
                    className="admin-action-btn danger"
                    onClick={() => handleDelete('blogs', blog.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <style>{`
        .admin-shell {
          display: flex;
          min-height: calc(100vh - 64px);
          background: #09090b;
          font-family: 'Inter', sans-serif;
        }

        /* ---- Sidebar ---- */
        .admin-sidebar {
          width: 220px;
          flex-shrink: 0;
          background: #09090b;
          border-right: 1px solid #18181b;
          display: flex;
          flex-direction: column;
          padding: 24px 0;
          position: sticky;
          top: 64px;
          height: calc(100vh - 64px);
          overflow-y: auto;
        }

        .admin-sidebar-header {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 0 20px 20px;
          border-bottom: 1px solid #18181b;
          margin-bottom: 12px;
        }

        .admin-brand-icon {
          width: 30px;
          height: 30px;
          background: #dc2626;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #fff;
          flex-shrink: 0;
        }

        .admin-brand-title {
          font-size: 13px;
          font-weight: 600;
          color: #fafafa;
          letter-spacing: -0.01em;
        }

        .admin-brand-sub {
          font-size: 11px;
          color: #52525b;
          margin-top: 1px;
        }

        .admin-nav {
          flex: 1;
          padding: 4px 12px;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .admin-nav-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 10px;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 500;
          color: #71717a;
          background: transparent;
          border: none;
          cursor: pointer;
          width: 100%;
          text-align: left;
          transition: color 0.15s, background 0.15s;
          position: relative;
        }

        .admin-nav-item:hover {
          color: #fafafa;
          background: #18181b;
        }

        .admin-nav-item.active {
          color: #fafafa;
          background: #18181b;
        }

        .admin-nav-arrow {
          margin-left: auto;
          color: #52525b;
        }

        .admin-sidebar-footer {
          padding: 16px 12px 0;
          border-top: 1px solid #18181b;
          margin-top: 8px;
        }

        .admin-seed-btn {
          width: 100%;
          padding: 8px 10px;
          background: transparent;
          border: 1px solid #27272a;
          border-radius: 6px;
          color: #a1a1aa;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: border-color 0.15s, color 0.15s;
        }

        .admin-seed-btn:hover {
          border-color: #3f3f46;
          color: #fafafa;
        }

        /* ---- Main ---- */
        .admin-main {
          flex: 1;
          min-width: 0;
          padding: 32px 36px;
          overflow-x: auto;
        }

        .admin-topbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 28px;
          gap: 16px;
          flex-wrap: wrap;
        }

        .admin-topbar-left {
          display: flex;
          align-items: baseline;
          gap: 12px;
        }

        .admin-page-title {
          font-size: 22px;
          font-weight: 600;
          color: #fafafa;
          letter-spacing: -0.03em;
        }

        .admin-record-count {
          font-size: 12px;
          color: #52525b;
          font-weight: 500;
        }

        .admin-search-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .admin-search-icon {
          position: absolute;
          left: 10px;
          color: #52525b;
          pointer-events: none;
        }

        .admin-search-input {
          padding: 8px 32px 8px 32px;
          background: #18181b;
          border: 1px solid #27272a;
          border-radius: 7px;
          color: #fafafa;
          font-size: 13px;
          font-family: inherit;
          width: 260px;
          outline: none;
          transition: border-color 0.15s;
        }

        .admin-search-input::placeholder {
          color: #52525b;
        }

        .admin-search-input:focus {
          border-color: #3f3f46;
        }

        .admin-search-clear {
          position: absolute;
          right: 10px;
          background: none;
          border: none;
          color: #52525b;
          cursor: pointer;
          display: flex;
          align-items: center;
          padding: 0;
          transition: color 0.15s;
        }

        .admin-search-clear:hover {
          color: #a1a1aa;
        }

        /* ---- Table ---- */
        .admin-table-wrap {
          background: #18181b;
          border: 1px solid #27272a;
          border-radius: 10px;
          overflow: hidden;
        }

        .admin-table {
          width: 100%;
          border-collapse: collapse;
        }

        .admin-table thead tr {
          background: #27272a;
          border-bottom: 1px solid #3f3f46;
        }

        .admin-table th {
          padding: 11px 16px;
          text-align: left;
          font-size: 11px;
          font-weight: 600;
          color: #71717a;
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }

        .admin-table tbody tr {
          border-bottom: 1px solid #27272a;
          transition: background 0.1s;
        }

        .admin-table tbody tr:last-child {
          border-bottom: none;
        }

        .admin-table tbody tr:hover {
          background: #27272a;
        }

        .admin-table td {
          padding: 12px 16px;
          font-size: 13px;
          vertical-align: middle;
        }

        .admin-td-primary {
          color: #fafafa;
          font-weight: 500;
        }

        .admin-td-muted {
          color: #a1a1aa;
        }

        .admin-td-accent {
          color: #f97316;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }

        .admin-empty {
          text-align: center;
          color: #52525b;
          font-size: 13px;
          padding: 40px 16px;
        }

        /* ---- Badges ---- */
        .admin-role-badge {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }

        .admin-role-badge.role-admin {
          background: #450a0a;
          color: #fca5a5;
          border: 1px solid #7f1d1d;
        }

        .admin-role-badge.role-owner {
          background: #1c1917;
          color: #d4a87a;
          border: 1px solid #44403c;
        }

        .admin-role-badge.role-student {
          background: #18181b;
          color: #a1a1aa;
          border: 1px solid #3f3f46;
        }

        .admin-status-badge {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 600;
          text-transform: capitalize;
        }

        .admin-status-badge.status-pending {
          background: #1c1917;
          color: #fbbf24;
          border: 1px solid #44403c;
        }

        .admin-status-badge.status-accepted {
          background: #052e16;
          color: #86efac;
          border: 1px solid #166534;
        }

        .admin-status-badge.status-rejected {
          background: #450a0a;
          color: #fca5a5;
          border: 1px solid #7f1d1d;
        }

        .admin-attend-badge {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 600;
          text-transform: capitalize;
        }

        .admin-attend-badge.present {
          background: #052e16;
          color: #86efac;
          border: 1px solid #166534;
        }

        .admin-attend-badge.absent {
          background: #450a0a;
          color: #fca5a5;
          border: 1px solid #7f1d1d;
        }

        /* ---- Row actions ---- */
        .admin-row-actions {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .admin-action-btn {
          padding: 5px 10px;
          background: transparent;
          border: 1px solid #3f3f46;
          border-radius: 5px;
          color: #a1a1aa;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 4px;
          transition: border-color 0.15s, color 0.15s, background 0.15s;
          font-family: inherit;
        }

        .admin-action-btn:hover {
          border-color: #52525b;
          color: #fafafa;
        }

        .admin-action-btn.danger {
          border-color: #3f3f46;
          color: #71717a;
        }

        .admin-action-btn.danger:hover {
          border-color: #7f1d1d;
          color: #fca5a5;
          background: #170000;
        }

        /* ---- Blog ---- */
        .admin-blogs-wrap {
          display: flex;
          flex-direction: column;
          gap: 28px;
        }

        .admin-blog-form {
          background: #18181b;
          border: 1px solid #27272a;
          border-radius: 10px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .admin-form-header {
          font-size: 14px;
          font-weight: 600;
          color: #fafafa;
          letter-spacing: -0.01em;
          margin-bottom: 4px;
        }

        .admin-form-field {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .admin-form-field label {
          font-size: 12px;
          font-weight: 500;
          color: #71717a;
        }

        .admin-form-input,
        .admin-form-textarea,
        .admin-form-file {
          background: #09090b;
          border: 1px solid #27272a;
          border-radius: 6px;
          color: #fafafa;
          font-family: inherit;
          font-size: 13px;
          padding: 9px 12px;
          outline: none;
          transition: border-color 0.15s;
        }

        .admin-form-input:focus,
        .admin-form-textarea:focus {
          border-color: #3f3f46;
        }

        .admin-form-textarea {
          min-height: 110px;
          resize: vertical;
        }

        .admin-form-file {
          padding: 7px 10px;
          cursor: pointer;
        }

        .admin-img-preview {
          width: 100px;
          height: 100px;
          border-radius: 6px;
          overflow: hidden;
          border: 1px solid #27272a;
          margin-top: 8px;
        }

        .admin-img-preview img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .admin-publish-btn {
          align-self: flex-start;
          padding: 9px 18px;
          background: #fafafa;
          color: #09090b;
          border: none;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          transition: background 0.15s;
        }

        .admin-publish-btn:hover {
          background: #e4e4e7;
        }

        .admin-blog-list {
          display: flex;
          flex-direction: column;
          gap: 1px;
          background: #18181b;
          border: 1px solid #27272a;
          border-radius: 10px;
          overflow: hidden;
        }

        .admin-blog-list-header {
          font-size: 12px;
          font-weight: 600;
          color: #71717a;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          padding: 12px 16px;
          background: #27272a;
          border-bottom: 1px solid #3f3f46;
        }

        .admin-blog-item {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          padding: 14px 16px;
          border-bottom: 1px solid #27272a;
          background: #18181b;
          transition: background 0.1s;
        }

        .admin-blog-item:last-child {
          border-bottom: none;
        }

        .admin-blog-item:hover {
          background: #1f1f22;
        }

        .admin-blog-thumb {
          width: 56px;
          height: 56px;
          border-radius: 6px;
          overflow: hidden;
          border: 1px solid #27272a;
          flex-shrink: 0;
        }

        .admin-blog-thumb img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .admin-blog-meta {
          flex: 1;
          min-width: 0;
        }

        .admin-blog-title {
          font-size: 14px;
          font-weight: 600;
          color: #fafafa;
          letter-spacing: -0.01em;
          margin-bottom: 2px;
        }

        .admin-blog-byline {
          font-size: 11px;
          color: #52525b;
          margin-bottom: 6px;
        }

        .admin-blog-excerpt {
          font-size: 12px;
          color: #71717a;
          line-height: 1.5;
          white-space: pre-wrap;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        /* ---- Access denied ---- */
        .admin-denied {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          min-height: calc(100vh - 64px);
          width: 100%;
          color: #3f3f46;
        }

        .admin-denied p {
          font-size: 14px;
          color: #52525b;
        }

        @media (max-width: 768px) {
          .admin-shell {
            flex-direction: column;
          }

          .admin-sidebar {
            width: 100%;
            height: auto;
            position: static;
            flex-direction: row;
            padding: 0;
            border-right: none;
            border-bottom: 1px solid #18181b;
            overflow-x: auto;
            overflow-y: visible;
          }

          .admin-sidebar-header {
            display: none;
          }

          .admin-nav {
            flex-direction: row;
            padding: 0 8px;
            gap: 0;
            flex-wrap: nowrap;
          }

          .admin-nav-item {
            border-radius: 0;
            padding: 12px 14px;
            white-space: nowrap;
            border-bottom: 2px solid transparent;
            background: transparent !important;
          }

          .admin-nav-item.active {
            border-bottom: 2px solid #fafafa;
            color: #fafafa;
          }

          .admin-nav-arrow {
            display: none;
          }

          .admin-sidebar-footer {
            display: none;
          }

          .admin-main {
            padding: 20px 16px;
          }

          .admin-topbar {
            flex-direction: column;
            align-items: flex-start;
            gap: 12px;
          }

          .admin-search-input {
            width: 100%;
          }

          .admin-search-wrap {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
