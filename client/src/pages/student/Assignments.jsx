import { useState, useEffect } from 'react';
import { classesAPI, assignmentsAPI, submissionsAPI } from '../../api';
import Modal from '../../components/Modal';
import { useToast } from '../../context/ToastContext';

export default function StudentAssignments() {
    const [classes, setClasses] = useState([]);
    const [selectedClass, setSelectedClass] = useState('');
    const [assignments, setAssignments] = useState([]);
    const [loading, setLoading] = useState(true);
    const { addToast } = useToast();

    // UI State
    const [activeTab, setActiveTab] = useState('active'); // 'active' | 'completed'

    // Submission Modal State
    const [modalOpen, setModalOpen] = useState(false);
    const [selectedAssignment, setSelectedAssignment] = useState(null);
    const [content, setContent] = useState('');
    const [file, setFile] = useState(null);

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
            const res = await classesAPI.getAll();
            setClasses(res.data);
            if (res.data.length > 0) {
                setSelectedClass(res.data[0].class_id.toString());
            }
        } catch (error) {
            console.error('Failed to fetch classes:', error);
            addToast('Ангиудын мэдээллийг авахад алдаа гарлаа', 'error');
        } finally {
            setLoading(false);
        }
    };

    const fetchAssignments = async () => {
        try {
            const res = await assignmentsAPI.getByClass(selectedClass);
            const mySubmissionsRes = await submissionsAPI.getMy();
            const mySubmissions = mySubmissionsRes.data;

            const merged = res.data.map(assignment => {
                const sub = mySubmissions.find(s => s.assignment_id === assignment.assignment_id);
                return { ...assignment, mySubmission: sub };
            });

            setAssignments(merged);
        } catch (error) {
            console.error('Failed to fetch assignments:', error);
            addToast('Даалгавар татахад алдаа гарлаа', 'error');
        }
    };

    const openSubmitModal = (assignment) => {
        setSelectedAssignment(assignment);
        setContent('');
        setFile(null);
        setModalOpen(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const formData = new FormData();
            formData.append('assignment_id', selectedAssignment.assignment_id);
            if (content) formData.append('content', content);
            if (file) formData.append('file', file);

            await submissionsAPI.submit(formData);

            setModalOpen(false);
            setContent('');
            setFile(null);
            fetchAssignments();
            addToast('Даалгавар амжилттай илгээгдлээ!', 'success');
        } catch (error) {
            addToast(error.response?.data?.error || 'Алдаа гарлаа', 'error');
        }
    };

    const isOverdue = (dueDate) => {
        if (!dueDate) return false;
        return new Date(dueDate) < new Date();
    };

    const filteredAssignments = assignments.filter(a => {
        const isSubmitted = !!a.mySubmission;
        if (activeTab === 'active') return !isSubmitted;
        if (activeTab === 'completed') return isSubmitted;
        return true;
    });

    if (loading) {
        return <div className="empty-state"><div className="empty-state-icon">⏳</div>Уншиж байна...</div>;
    }

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Даалгавар</h1>
                <p className="page-subtitle">Даалгавар харах, илгээх</p>
            </div>

            <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
                <select
                    className="form-input form-select"
                    style={{ maxWidth: '300px' }}
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                >
                    {classes.map((cls) => (
                        <option key={cls.class_id} value={cls.class_id}>
                            {cls.class_name}
                        </option>
                    ))}
                </select>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                        className={`btn ${activeTab === 'active' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setActiveTab('active')}
                    >
                        📋 Хийх ({assignments.filter(a => !a.mySubmission).length})
                    </button>
                    <button
                        className={`btn ${activeTab === 'completed' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => setActiveTab('completed')}
                    >
                        ✅ Дууссан ({assignments.filter(a => !!a.mySubmission).length})
                    </button>
                </div>
            </div>

            {filteredAssignments.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">
                        {activeTab === 'active' ? '🎉' : '📂'}
                    </div>
                    <p>
                        {activeTab === 'active'
                            ? 'Хийх даалгавар байхгүй байна'
                            : 'Дууссан даалгавар байхгүй байна'}
                    </p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1rem' }}>
                    {filteredAssignments.map((assignment) => (
                        <div key={assignment.assignment_id} className="card">
                            <div className="card-header">
                                <h3 className="card-title">{assignment.title}</h3>
                                {assignment.mySubmission ? (
                                    <span className="badge badge-success">Илгээсэн</span>
                                ) : isOverdue(assignment.due_date) ? (
                                    <span className="badge badge-danger">Хугацаа дууссан</span>
                                ) : (
                                    <span className="badge badge-primary">Идэвхтэй</span>
                                )}
                            </div>
                            <div className="card-body">
                                {assignment.description && (
                                    <p style={{ marginBottom: '1rem', whiteSpace: 'pre-wrap' }}>{assignment.description}</p>
                                )}
                                <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                                    Дуусах хугацаа: {assignment.due_date
                                        ? new Date(assignment.due_date).toLocaleDateString('mn-MN')
                                        : 'Тодорхойгүй'}
                                </p>

                                {assignment.mySubmission && (
                                    <div style={{
                                        marginTop: '1rem',
                                        padding: '0.75rem',
                                        background: 'var(--bg-secondary)',
                                        borderRadius: 'var(--radius-md)',
                                        border: '1px solid var(--border-color)',
                                        fontSize: '0.9rem'
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                            <span style={{ fontWeight: 'bold' }}>Таны хариулт:</span>
                                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                                {new Date(assignment.mySubmission.submitted_at).toLocaleDateString('mn-MN')}
                                            </span>
                                        </div>

                                        {assignment.mySubmission.content && <p style={{ marginBottom: '0.5rem' }}>{assignment.mySubmission.content}</p>}
                                        {assignment.mySubmission.file_url && (
                                            <a
                                                href={`http://localhost:5000/${assignment.mySubmission.file_url}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="btn btn-secondary btn-sm"
                                                style={{ marginTop: '0.5rem', display: 'inline-flex' }}
                                            >
                                                📄 Хавсаргасан файл
                                            </a>
                                        )}
                                        {assignment.mySubmission.grade && (
                                            <div style={{ marginTop: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-color)', fontWeight: 'bold', color: 'var(--success)' }}>
                                                Үнэлгээ: {assignment.mySubmission.grade}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {!assignment.mySubmission && (
                                    <button
                                        className="btn btn-primary"
                                        style={{ marginTop: '1rem', width: '100%' }}
                                        onClick={() => openSubmitModal(assignment)}
                                        disabled={isOverdue(assignment.due_date)}
                                    >
                                        📤 Хариу илгээх
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Даалгавар илгээх">
                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '1rem', padding: '1rem', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                        <strong style={{ display: 'block', marginBottom: '0.5rem' }}>{selectedAssignment?.title}</strong>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Файл эсвэл тайлбар, эсвэл хоёуланг нь оруулна уу.</p>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Тайлбар / Текст хариулт</label>
                        <textarea
                            className="form-input"
                            rows="4"
                            placeholder="Хариултаа энд бичиж болно..."
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                        ></textarea>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Файл хавсаргах</label>
                        <input
                            type="file"
                            className="form-input"
                            onChange={(e) => setFile(e.target.files[0])}
                        />
                    </div>

                    <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: '1rem' }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                            Болих
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={!content && !file}>
                            Илгээх
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
