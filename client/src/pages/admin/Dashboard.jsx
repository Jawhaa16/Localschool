import { useState, useEffect } from 'react';
import { usersAPI, classesAPI, announcementsAPI } from '../../api';
import Modal from '../../components/Modal';

export default function AdminDashboard() {
    const [stats, setStats] = useState({
        teachers: 0,
        students: 0,
        classes: 0,
    });
    const [announcements, setAnnouncements] = useState([]);
    const [loading, setLoading] = useState(true);

    // Announcement Modal
    const [modalOpen, setModalOpen] = useState(false);
    const [formData, setFormData] = useState({ title: '', content: '' });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [usersRes, classesRes, announceRes] = await Promise.all([
                usersAPI.getAll(),
                classesAPI.getAll(),
                announcementsAPI.getAll()
            ]);

            const users = usersRes.data;
            const teachers = users.filter(u => u.role === 'teacher');
            const students = users.filter(u => u.role === 'student');

            setStats({
                teachers: teachers.length,
                students: students.length,
                classes: classesRes.data.length,
            });

            setAnnouncements(announceRes.data);
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateAnnouncement = async (e) => {
        e.preventDefault();
        try {
            await announcementsAPI.create(formData);
            setModalOpen(false);
            setFormData({ title: '', content: '' });
            fetchData();
        } catch (error) {
            alert('Зарлал нэмэхэд алдаа гарлаа');
        }
    };

    const handleDeleteAnnouncement = async (id) => {
        if (!confirm('Устгахдаа итгэлтэй байна уу?')) return;
        try {
            await announcementsAPI.delete(id);
            fetchData();
        } catch (error) {
            alert('Устгахад алдаа гарлаа');
        }
    };

    if (loading) {
        return <div className="empty-state"><div className="empty-state-icon">⏳</div>Уншиж байна...</div>;
    }

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Админ дашбоард</h1>
                <p className="page-subtitle">Системийн ерөнхий мэдээлэл</p>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon primary">👨‍🏫</div>
                    <div className="stat-content">
                        <h3>{stats.teachers}</h3>
                        <p>Багш нар</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon secondary">👨‍🎓</div>
                    <div className="stat-content">
                        <h3>{stats.students}</h3>
                        <p>Оюутнууд</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon accent">🏫</div>
                    <div className="stat-content">
                        <h3>{stats.classes}</h3>
                        <p>Ангиуд</p>
                    </div>
                </div>
            </div>

            <div className="table-container">
                <div className="table-header">
                    <h3 className="table-title">📢 Зарлалын самбар</h3>
                    <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
                        ➕ Зарлал нэмэх
                    </button>
                </div>

                {announcements.length === 0 ? (
                    <div className="empty-state" style={{ padding: '2rem' }}>
                        <p>Одоогоор зарлал байхгүй байна</p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1rem' }}>
                        {announcements.map((announcement) => (
                            <div key={announcement.id} style={{
                                padding: '1.5rem',
                                border: '1px solid var(--border-color)',
                                borderRadius: '0.75rem',
                                backgroundColor: 'var(--bg-secondary)',
                                position: 'relative',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.5rem'
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <h4 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--primary)' }}>{announcement.title}</h4>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                            📅 {new Date(announcement.created_at).toLocaleDateString('mn-MN')}
                                        </span>
                                        <button
                                            className="btn btn-danger btn-sm"
                                            onClick={() => handleDeleteAnnouncement(announcement.id)}
                                            title="Устгах"
                                        >
                                            🗑️
                                        </button>
                                    </div>
                                </div>
                                <p style={{ margin: 0, whiteSpace: 'pre-wrap', color: 'var(--text-primary)', lineHeight: '1.5' }}>
                                    {announcement.content}
                                </p>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                                    Нийтэлсэн: {announcement.author || 'Админ'}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Шинэ зарлал нэмэх">
                <form onSubmit={handleCreateAnnouncement}>
                    <div className="form-group">
                        <label className="form-label">Гарчиг</label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Зарлалын гарчиг"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Агуулга</label>
                        <textarea
                            className="form-input"
                            rows="5"
                            placeholder="Зарлалын дэлгэрэнгүй..."
                            value={formData.content}
                            onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                            required
                            style={{ resize: 'vertical' }}
                        ></textarea>
                    </div>

                    <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: '1rem' }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                            Болих
                        </button>
                        <button type="submit" className="btn btn-primary">
                            Нийтлэх
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
