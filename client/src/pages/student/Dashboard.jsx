import { useState, useEffect } from 'react';
import { classesAPI, submissionsAPI, announcementsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

export default function StudentDashboard() {
    const { user } = useAuth();
    const [classes, setClasses] = useState([]);
    const [submissions, setSubmissions] = useState([]);
    const [announcements, setAnnouncements] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [classesRes, submissionsRes, announceRes] = await Promise.all([
                classesAPI.getAll(),
                submissionsAPI.getMy(),
                announcementsAPI.getAll()
            ]);
            setClasses(classesRes.data);
            setSubmissions(submissionsRes.data);
            setAnnouncements(announceRes.data);
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    };

    const gradedSubmissions = submissions.filter(s => s.grade);

    if (loading) {
        return <div className="empty-state"><div className="empty-state-icon">⏳</div>Уншиж байна...</div>;
    }

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Сайн байна уу, {user?.full_name}! 👋</h1>
                <p className="page-subtitle">Оюутны дашбоард</p>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon primary">📚</div>
                    <div className="stat-content">
                        <h3>{classes.length}</h3>
                        <p>Нийт ангиуд</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon secondary">✅</div>
                    <div className="stat-content">
                        <h3>{submissions.length}</h3>
                        <p>Илгээсэн даалгавар</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon accent">📊</div>
                    <div className="stat-content">
                        <h3>{gradedSubmissions.length}</h3>
                        <p>Үнэлгээ авсан</p>
                    </div>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem' }}>
                {/* Announcements Section */}
                <div className="table-container">
                    <div className="table-header">
                        <h3 className="table-title">📢 Зарлалын самбар</h3>
                    </div>
                    {announcements.length === 0 ? (
                        <div className="empty-state" style={{ padding: '1rem' }}>
                            <p>Зарлал байхгүй байна</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1rem' }}>
                            {announcements.map((a) => (
                                <div key={a.id} style={{
                                    padding: '1rem',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '0.5rem',
                                    backgroundColor: 'var(--bg-secondary)'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                        <h4 style={{ margin: 0, color: 'var(--primary)' }}>{a.title}</h4>
                                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                            {new Date(a.created_at).toLocaleDateString('mn-MN')}
                                        </span>
                                    </div>
                                    <p style={{ margin: 0, whiteSpace: 'pre-wrap', lineHeight: '1.4' }}>{a.content}</p>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                                        Нийтэлсэн: {a.author || 'Админ'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="table-container">
                    <div className="table-header">
                        <h3 className="table-title">Сүүлийн үнэлгээ</h3>
                    </div>
                    {gradedSubmissions.length === 0 ? (
                        <div className="empty-state" style={{ padding: '2rem' }}>
                            <div className="empty-state-icon">📈</div>
                            <p>Үнэлгээ байхгүй байна</p>
                        </div>
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>Даалгавар</th>
                                    <th>Анги</th>
                                    <th>Үнэлгээ</th>
                                    <th>Огноо</th>
                                </tr>
                            </thead>
                            <tbody>
                                {gradedSubmissions.slice(0, 5).map((sub) => (
                                    <tr key={sub.submission_id}>
                                        <td><strong>{sub.assignment_title}</strong></td>
                                        <td>{sub.class_name}</td>
                                        <td>
                                            <span className="badge badge-teacher">{sub.grade}</span>
                                        </td>
                                        <td>{new Date(sub.submitted_at).toLocaleDateString('mn-MN')}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}
