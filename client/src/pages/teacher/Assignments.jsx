import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { classesAPI, assignmentsAPI, submissionsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/Modal';
import { useToast } from '../../context/ToastContext';

export default function TeacherAssignments() {
    const { user } = useAuth();
    const [searchParams] = useSearchParams();
    const classIdParam = searchParams.get('class');
    const { addToast } = useToast();

    const [classes, setClasses] = useState([]);
    const [selectedClass, setSelectedClass] = useState(classIdParam || '');
    const [assignments, setAssignments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);

    // Submissions View State (instead of modal)
    const [viewingSubmissions, setViewingSubmissions] = useState(null); // assignment object or null
    const [submissions, setSubmissions] = useState([]);

    const [formData, setFormData] = useState({ title: '', description: '', due_date: '' });

    useEffect(() => {
        fetchClasses();
    }, []);

    useEffect(() => {
        if (selectedClass) {
            fetchAssignments();
        }
    }, [selectedClass]);

    const fetchClasses = async () => {
        try {
            const res = await classesAPI.getByTeacher(user.user_id);
            setClasses(res.data);
            if (res.data.length > 0 && !selectedClass) {
                setSelectedClass(res.data[0].class_id.toString());
            }
        } catch (error) {
            console.error('Failed to fetch classes:', error);
            addToast('Ангиудын мэдээлэл авахад алдаа гарлаа', 'error');
        } finally {
            setLoading(false);
        }
    };

    const fetchAssignments = async () => {
        try {
            const res = await assignmentsAPI.getByClass(selectedClass);
            setAssignments(res.data);
        } catch (error) {
            console.error('Failed to fetch assignments:', error);
            addToast('Даалгавар татахад алдаа гарлаа', 'error');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await assignmentsAPI.create({ ...formData, class_id: selectedClass });
            setModalOpen(false);
            setFormData({ title: '', description: '', due_date: '' });
            fetchAssignments();
            addToast('Даалгавар амжилттай нэмэгдлээ', 'success');
        } catch (error) {
            addToast(error.response?.data?.error || 'Алдаа гарлаа', 'error');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Устгахдаа итгэлтэй байна уу?')) return;
        try {
            await assignmentsAPI.delete(id);
            fetchAssignments();
            addToast('Даалгавар устгагдлаа', 'success');
        } catch (error) {
            addToast(error.response?.data?.error || 'Алдаа гарлаа', 'error');
        }
    };

    const viewSubmissions = async (assignment) => {
        setViewingSubmissions(assignment);
        try {
            const res = await submissionsAPI.getByAssignment(assignment.assignment_id);
            setSubmissions(res.data);
        } catch (error) {
            addToast('Илгээлтүүдийг авахад алдаа гарлаа', 'error');
            setViewingSubmissions(null);
        }
    };

    const handleGrade = async (submissionId, grade) => {
        try {
            await submissionsAPI.grade(submissionId, grade);
            const res = await submissionsAPI.getByAssignment(viewingSubmissions.assignment_id);
            setSubmissions(res.data);
            addToast('Үнэлгээ хадгалагдлаа', 'success');
        } catch (error) {
            addToast(error.response?.data?.error || 'Алдаа гарлаа', 'error');
        }
    };

    if (loading) {
        return <div className="empty-state"><div className="empty-state-icon">⏳</div>Уншиж байна...</div>;
    }

    if (classes.length === 0) {
        return (
            <div className="empty-state">
                <div className="empty-state-icon">📚</div>
                <p>Танд хуваарилсан анги байхгүй байна</p>
            </div>
        );
    }

    // Drill-down View: Submissions
    if (viewingSubmissions) {
        return (
            <div>
                <div className="page-header" style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
                    <button onClick={() => setViewingSubmissions(null)} className="btn btn-secondary btn-icon">
                        ⬅️
                    </button>
                    <div>
                        <h1 className="page-title">{viewingSubmissions.title} - Илгээлтүүд</h1>
                        <p className="page-subtitle">Сурагчдын илгээсэн даалгаврууд</p>
                    </div>
                </div>

                {submissions.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-state-icon">📭</div>
                        <p>Одоогоор илгээлт ирээгүй байна</p>
                    </div>
                ) : (
                    <div className="card">
                        <table>
                            <thead>
                                <tr>
                                    <th>Сурагч</th>
                                    <th>Илгээсэн огноо</th>
                                    <th>Агуулга / Файл</th>
                                    <th>Үнэлгээ</th>
                                </tr>
                            </thead>
                            <tbody>
                                {submissions.map((sub) => (
                                    <tr key={sub.submission_id}>
                                        <td>
                                            <strong>{sub.student_name}</strong>
                                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{sub.student_email}</div>
                                        </td>
                                        <td>{new Date(sub.submitted_at).toLocaleString('mn-MN')}</td>
                                        <td>
                                            {sub.content && <p style={{ marginBottom: '0.5rem', whiteSpace: 'pre-wrap', maxHeight: '100px', overflowY: 'auto' }}>{sub.content}</p>}
                                            {sub.content_url && (
                                                <a
                                                    href={`http://localhost:5000/${sub.content_url}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="btn btn-secondary btn-sm"
                                                    style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                                                >
                                                    📄 Файл үзэх
                                                </a>
                                            )}
                                            {!sub.content && !sub.content_url && <span style={{ color: 'var(--text-muted)' }}>Хоосон</span>}
                                        </td>
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                <input
                                                    type="number"
                                                    className="form-input"
                                                    style={{ width: '80px', padding: '0.25rem 0.5rem' }}
                                                    placeholder="0-100"
                                                    value={sub.grade || ''}
                                                    onChange={(e) => {
                                                        // Update local state smoothly before saving (optional, but handling via blur or enter is better for API calls)
                                                        // For simplicity, we save on blur or dedicated button. 
                                                        // Actually the previous code saved on change... which spams API. 
                                                        // Let's add a save button or use onBlur.
                                                        // For now, let's keep simple input but maybe add a helper "Enter-ээр хадгална"
                                                    }}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            handleGrade(sub.submission_id, e.target.value);
                                                            e.target.blur();
                                                        }
                                                    }}
                                                    onBlur={(e) => handleGrade(sub.submission_id, e.target.value)}
                                                />
                                                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>%</span>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Даалгавар</h1>
                <p className="page-subtitle">Даалгавар үүсгэх, үнэлгээ өгөх</p>
            </div>

            <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <select
                    className="form-input form-select"
                    style={{ maxWidth: '300px' }}
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                >
                    {classes.map((cls) => (
                        <option key={cls.class_id} value={cls.class_id}>{cls.class_name}</option>
                    ))}
                </select>

                <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
                    ➕ Даалгавар нэмэх
                </button>
            </div>

            {assignments.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">📝</div>
                    <p>Даалгавар байхгүй байна</p>
                </div>
            ) : (
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Гарчиг</th>
                                <th>Тайлбар</th>
                                <th>Дуусах хугацаа</th>
                                <th>Үйлдэл</th>
                            </tr>
                        </thead>
                        <tbody>
                            {assignments.map((assignment) => (
                                <tr key={assignment.assignment_id}>
                                    <td><strong>{assignment.title}</strong></td>
                                    <td>
                                        <div style={{ maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {assignment.description || '-'}
                                        </div>
                                    </td>
                                    <td>
                                        {assignment.due_date
                                            ? new Date(assignment.due_date).toLocaleDateString('mn-MN')
                                            : '-'
                                        }
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                                            <button className="btn btn-primary btn-sm" onClick={() => viewSubmissions(assignment)}>
                                                📋 Илгээлт
                                            </button>
                                            <button className="btn btn-danger btn-sm" onClick={() => handleDelete(assignment.assignment_id)}>
                                                🗑️
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Create Assignment Modal */}
            <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Даалгавар нэмэх">
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Гарчиг</label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Даалгаврын нэр"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Тайлбар</label>
                        <textarea
                            className="form-input"
                            rows="3"
                            placeholder="Нэмэлт тайлбар..."
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Дуусах хугацаа</label>
                        <input
                            type="date"
                            className="form-input"
                            value={formData.due_date}
                            onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                        />
                    </div>

                    <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: '1rem' }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                            Болих
                        </button>
                        <button type="submit" className="btn btn-primary">Нэмэх</button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
