import { useState, useEffect } from 'react';
import { classesAPI, announcementsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

export default function TeacherDashboard() {
    const { user } = useAuth();
    const [classes, setClasses] = useState([]);
    const [announcements, setAnnouncements] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [classRes, annRes] = await Promise.all([
                classesAPI.getByTeacher(user.user_id),
                announcementsAPI.getAll()
            ]);
            setClasses(classRes.data);
            setAnnouncements(annRes.data);
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <div className="empty-state"><div className="empty-state-icon">⏳</div>Уншиж байна...</div>;
    }

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Сайн байна уу, {user?.full_name}! 👋</h1>
                <p className="page-subtitle">Багшийн дашбоард</p>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon primary">🏫</div>
                    <div className="stat-content">
                        <h3>{classes.length}</h3>
                        <p>Миний ангиуд</p>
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

                {/* Classes Section */}
                <div className="table-container">
                    <div className="table-header">
                        <h3 className="table-title">Миний ангиуд</h3>
                    </div>
                    {classes.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">📚</div>
                            <p>Танд хуваарилсан анги байхгүй байна</p>
                        </div>
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>Ангийн нэр</th>
                                    <th>Мэргэжил</th>
                                    <th>Үүрэг</th>
                                    <th>Үүсгэсэн</th>
                                </tr>
                            </thead>
                            <tbody>
                                {classes.map((cls) => (
                                    <tr key={cls.class_id}>
                                        <td><strong>{cls.class_name}</strong></td>
                                        <td>{cls.profession || '-'}</td>
                                        <td>
                                            {cls.teacher_name ? (
                                                <span className="badge badge-teacher">Даасан багш</span>
                                            ) : (
                                                <span className="badge badge-student" style={{ backgroundColor: '#e0f2fe', color: '#0369a1' }}>Хичээл заадаг</span>
                                            )}
                                        </td>
                                        <td>{new Date(cls.created_at).toLocaleDateString('mn-MN')}</td>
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
