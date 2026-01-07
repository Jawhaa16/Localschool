import { useState, useEffect } from 'react';
import { classesAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Link } from 'react-router-dom';

export default function TeacherClasses() {
    const { user } = useAuth();
    const [classes, setClasses] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchClasses();
    }, []);

    const fetchClasses = async () => {
        try {
            const res = await classesAPI.getByTeacher(user.user_id);
            setClasses(res.data);
        } catch (error) {
            console.error('Failed to fetch classes:', error);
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
                <h1 className="page-title">Миний ангиуд</h1>
                <p className="page-subtitle">Танд хуваарилагдсан ангиуд</p>
            </div>

            {classes.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">📚</div>
                    <p>Танд хуваарилсан анги байхгүй байна</p>
                    <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                        Админ тань ангид хуваарилах хэрэгтэй
                    </p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
                    {classes.map((cls) => (
                        <div key={cls.class_id} className="card">
                            <div className="card-header">
                                <h3 className="card-title">{cls.class_name}</h3>
                            </div>
                            <div className="card-body">
                                <p>Үүсгэсэн: {new Date(cls.created_at).toLocaleDateString('mn-MN')}</p>
                                <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                                    <Link to={`/teacher/materials?class=${cls.class_id}`} className="btn btn-primary btn-sm">
                                        📚 Хичээл
                                    </Link>
                                    <Link to={`/teacher/assignments?class=${cls.class_id}`} className="btn btn-secondary btn-sm">
                                        📝 Даалгавар
                                    </Link>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
