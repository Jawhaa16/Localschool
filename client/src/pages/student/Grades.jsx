import { useState, useEffect } from 'react';
import { submissionsAPI } from '../../api';

export default function StudentGrades() {
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchGrades();
    }, []);

    const fetchGrades = async () => {
        try {
            const res = await submissionsAPI.getMy();
            setSubmissions(res.data);
        } catch (error) {
            console.error('Failed to fetch grades:', error);
        } finally {
            setLoading(false);
        }
    };

    const gradedSubmissions = submissions.filter(s => s.grade);
    const pendingSubmissions = submissions.filter(s => !s.grade);

    if (loading) {
        return <div className="empty-state"><div className="empty-state-icon">⏳</div>Уншиж байна...</div>;
    }

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Үнэлгээ</h1>
                <p className="page-subtitle">Таны бүх даалгаврын үнэлгээ</p>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon primary">📊</div>
                    <div className="stat-content">
                        <h3>{gradedSubmissions.length}</h3>
                        <p>Үнэлгээ авсан</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon accent">⏳</div>
                    <div className="stat-content">
                        <h3>{pendingSubmissions.length}</h3>
                        <p>Хүлээгдэж буй</p>
                    </div>
                </div>
            </div>

            <div className="table-container">
                <div className="table-header">
                    <h3 className="table-title">Бүх илгээлтүүд</h3>
                </div>
                {submissions.length === 0 ? (
                    <div className="empty-state" style={{ padding: '2rem' }}>
                        <div className="empty-state-icon">📝</div>
                        <p>Та ямар нэгэн даалгавар илгээгээгүй байна</p>
                    </div>
                ) : (
                    <table>
                        <thead>
                            <tr>
                                <th>Даалгавар</th>
                                <th>Анги</th>
                                <th>Илгээсэн огноо</th>
                                <th>Үнэлгээ</th>
                                <th>Статус</th>
                            </tr>
                        </thead>
                        <tbody>
                            {submissions.map((sub) => (
                                <tr key={sub.submission_id}>
                                    <td><strong>{sub.assignment_title}</strong></td>
                                    <td>{sub.class_name}</td>
                                    <td>{new Date(sub.submitted_at).toLocaleDateString('mn-MN')}</td>
                                    <td>
                                        {sub.grade ? (
                                            <span style={{
                                                fontWeight: '600',
                                                color: 'var(--secondary)',
                                                fontSize: '1.125rem'
                                            }}>
                                                {sub.grade}
                                            </span>
                                        ) : (
                                            '-'
                                        )}
                                    </td>
                                    <td>
                                        {sub.grade ? (
                                            <span className="badge badge-student">Үнэлэгдсэн</span>
                                        ) : (
                                            <span className="badge badge-teacher">Хүлээгдэж буй</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
