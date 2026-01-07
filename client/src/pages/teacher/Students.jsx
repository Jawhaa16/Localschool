import { useState, useEffect } from 'react';
import { usersAPI } from '../../api';

export default function TeacherStudents() {
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStudents = async () => {
            try {
                const res = await usersAPI.getTeacherStudents();
                setStudents(res.data);
            } catch (error) {
                console.error('Failed to fetch students:', error);
                // Optional: set empty array or error state
                setStudents([]);
            } finally {
                setLoading(false);
            }
        };
        fetchStudents();
    }, []);

    if (loading) {
        return <div className="empty-state"><div className="empty-state-icon">⏳</div>Уншиж байна...</div>;
    }

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Миний сурагчид</h1>
                <p className="page-subtitle">Таны ангиудад суралцаж буй сурагчид</p>
            </div>

            <div className="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Нэр</th>
                            <th>Имэйл</th>
                            <th>Анги</th>
                            <th>Бүртгүүлсэн</th>
                        </tr>
                    </thead>
                    <tbody>
                        {students.length === 0 ? (
                            <tr>
                                <td colSpan="4" style={{ textAlign: 'center', padding: '2rem' }}>
                                    Сурагч байхгүй байна
                                </td>
                            </tr>
                        ) : (
                            students.map((student) => (
                                <tr key={student.user_id}>
                                    <td><strong>{student.full_name}</strong></td>
                                    <td>{student.email}</td>
                                    <td>
                                        <span style={{
                                            display: 'inline-block',
                                            padding: '0.25rem 0.5rem',
                                            borderRadius: '4px',
                                            backgroundColor: 'rgba(59, 130, 246, 0.1)',
                                            color: 'var(--primary)',
                                            fontWeight: '500',
                                            fontSize: '0.85rem'
                                        }}>
                                            {student.class_name}
                                        </span>
                                    </td>
                                    <td>{new Date(student.created_at).toLocaleDateString('mn-MN')}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
