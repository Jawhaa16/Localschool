import { useState, useEffect } from 'react';
import { usersAPI, classesAPI } from '../../api';
import Modal from '../../components/Modal';
import { useToast } from '../../context/ToastContext';

export default function AdminTeachers() {
    const [teachers, setTeachers] = useState([]);
    const [classes, setClasses] = useState([]);
    const [loading, setLoading] = useState(true);
    const { addToast } = useToast();

    // CRUD Modal State
    const [modalOpen, setModalOpen] = useState(false);
    const [editingTeacher, setEditingTeacher] = useState(null);
    const [formData, setFormData] = useState({ full_name: '', email: '', password: '', subject: '' });
    const [showPassword, setShowPassword] = useState(false);

    // Assign Classes Modal State
    const [assignModalOpen, setAssignModalOpen] = useState(false);
    const [assigningTeacher, setAssigningTeacher] = useState(null);
    const [selectedClasses, setSelectedClasses] = useState([]);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [teachersRes, classesRes] = await Promise.all([
                usersAPI.getByRole('teacher'),
                classesAPI.getAll()
            ]);
            setTeachers(teachersRes.data);
            setClasses(classesRes.data);
        } catch (error) {
            console.error('Failed to fetch data:', error);
            addToast('Өгөгдөл татахад алдаа гарлаа', 'error');
        } finally {
            setLoading(false);
        }
    };

    const openModal = (teacher = null) => {
        if (teacher) {
            setEditingTeacher(teacher);
            setFormData({ full_name: teacher.full_name, email: teacher.email, password: '', subject: teacher.subject || '' });
        } else {
            setEditingTeacher(null);
            setFormData({ full_name: '', email: '', password: '', subject: '' });
        }
        setModalOpen(true);
    };

    const openAssignModal = async (teacher) => {
        setAssigningTeacher(teacher);
        try {
            // Fetch currently assigned classes
            const res = await usersAPI.getAssignedClasses(teacher.user_id);
            setSelectedClasses(res.data); // Assuming API returns array of class_ids
            setAssignModalOpen(true);
        } catch (error) {
            console.error('Failed to fetch assigned classes:', error);
            addToast('Мэдээлэл авахад алдаа гарлаа', 'error');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Password validation
        if (formData.password) {
            const hasLength = formData.password.length >= 8;
            const hasUpper = /[A-Z]/.test(formData.password);
            const hasNumber = /\d/.test(formData.password);

            if (!hasLength || !hasUpper || !hasNumber) {
                addToast('Нууц үг шаардлага хангахгүй байна:\n- Дор хаяж 8 оронтой байх\n- Дор хаяж 1 том үсэгтэй байх\n- Дор хаяж 1 тоотой байх', 'warning', 5000);
                return;
            }
        } else if (!editingTeacher) {
            addToast('Нууц үг оруулна уу', 'warning');
            return;
        }

        try {
            if (editingTeacher) {
                const updateData = { ...formData, role: 'teacher' };
                if (!updateData.password) delete updateData.password;
                await usersAPI.update(editingTeacher.user_id, updateData);
                addToast('Багшийн мэдээлэл шинэчлэгдлээ', 'success');
            } else {
                await usersAPI.create({ ...formData, role: 'teacher' });
                addToast('Багш амжилттай нэмэгдлээ', 'success');
            }
            setModalOpen(false);
            fetchData();
        } catch (error) {
            console.error('Failed to save teacher:', error);
            addToast(error.response?.data?.error || 'Алдаа гарлаа', 'error');
        }
    };

    const handleAssignSubmit = async (e) => {
        e.preventDefault();
        try {
            await usersAPI.assignClasses(assigningTeacher.user_id, selectedClasses);
            setAssignModalOpen(false);
            addToast('Ангиуд амжилттай хуваарилагдлаа', 'success');
        } catch (error) {
            console.error('Failed to assign classes:', error);
            addToast(error.response?.data?.error || 'Алдаа гарлаа', 'error');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Устгахдаа итгэлтэй байна уу?')) return;
        try {
            await usersAPI.delete(id);
            addToast('Багш устгагдлаа', 'success');
            fetchData();
        } catch (error) {
            console.error('Failed to delete teacher:', error);
            addToast(error.response?.data?.error || 'Алдаа гарлаа', 'error');
        }
    };

    const toggleClassSelection = (classId) => {
        setSelectedClasses(prev =>
            prev.includes(classId)
                ? prev.filter(id => id !== classId)
                : [...prev, classId]
        );
    };

    if (loading) {
        return <div className="empty-state"><div className="empty-state-icon">⏳</div>Уншиж байна...</div>;
    }

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Багш нар</h1>
                <p className="page-subtitle">Багш нарыг удирдах</p>
            </div>

            <div className="table-container">
                <div className="table-header">
                    <h3 className="table-title">Бүх багш нар ({teachers.length})</h3>
                    <button className="btn btn-primary" onClick={() => openModal()}>
                        ➕ Багш нэмэх
                    </button>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Нэр</th>
                            <th>Мэргэжил</th>
                            <th>Имэйл</th>
                            <th>Бүртгүүлсэн</th>
                            <th>Үйлдэл</th>
                        </tr>
                    </thead>
                    <tbody>
                        {teachers.length === 0 ? (
                            <tr>
                                <td colSpan="6" style={{ textAlign: 'center', padding: '2rem' }}>
                                    Багш байхгүй байна
                                </td>
                            </tr>
                        ) : (
                            teachers.map((teacher) => (
                                <tr key={teacher.user_id}>
                                    <td>{teacher.user_id}</td>
                                    <td><strong>{teacher.full_name}</strong></td>
                                    <td>
                                        {teacher.subject ? (
                                            <span style={{
                                                display: 'inline-block',
                                                padding: '0.25rem 0.5rem',
                                                borderRadius: '4px',
                                                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                                                color: 'var(--success)',
                                                fontWeight: '500',
                                                fontSize: '0.85rem'
                                            }}>
                                                {teacher.subject}
                                            </span>
                                        ) : <span style={{ color: 'var(--text-muted)' }}>-</span>}
                                    </td>
                                    <td>{teacher.email}</td>
                                    <td>{new Date(teacher.created_at).toLocaleDateString('mn-MN')}</td>
                                    <td>
                                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                                            <button
                                                className="btn btn-secondary btn-sm"
                                                onClick={() => openAssignModal(teacher)}
                                                title="Анги хуваарилах"
                                                style={{ backgroundColor: '#8b5cf6', color: 'white', border: 'none' }}
                                            >
                                                📚 Анги
                                            </button>
                                            <button className="btn btn-secondary btn-sm" onClick={() => openModal(teacher)}>
                                                ✏️
                                            </button>
                                            <button className="btn btn-danger btn-sm" onClick={() => handleDelete(teacher.user_id)}>
                                                🗑️
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Create/Edit Teacher Modal */}
            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingTeacher ? 'Багш засах' : 'Шинэ багш нэмэх'}
            >
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Бүтэн нэр</label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Овог Нэр"
                            value={formData.full_name}
                            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Заадаг хичээл / Мэргэжил</label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Жишээ: Математик, Түүх"
                            value={formData.subject}
                            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Имэйл</label>
                        <input
                            type="email"
                            className="form-input"
                            placeholder="example@email.com"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">
                            Нууц үг {editingTeacher && '(хоосон орхивол өөрчлөхгүй)'}
                        </label>
                        <div style={{ position: 'relative' }}>
                            <input
                                type={showPassword ? "text" : "password"}
                                className="form-input"
                                placeholder="••••••••"
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                {...(!editingTeacher && { required: true })}
                                style={{ paddingRight: '2.5rem' }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                style={{
                                    position: 'absolute',
                                    right: '0.75rem',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    fontSize: '1.2rem',
                                    color: 'var(--text-secondary)',
                                    padding: 0
                                }}
                            >
                                {showPassword ? '🙈' : '👁️'}
                            </button>
                        </div>
                    </div>

                    <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: '1rem' }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                            Болих
                        </button>
                        <button type="submit" className="btn btn-primary">
                            {editingTeacher ? 'Хадгалах' : 'Нэмэх'}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Assign Classes Modal */}
            <Modal
                isOpen={assignModalOpen}
                onClose={() => setAssignModalOpen(false)}
                title={`Анги хуваарилах - ${assigningTeacher?.full_name}`}
            >
                <form onSubmit={handleAssignSubmit}>
                    <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>
                        Энэ багш ямар ангиудад хичээл заахыг сонгоно уу.
                    </p>

                    <div style={{
                        maxHeight: '300px',
                        overflowY: 'auto',
                        border: '1px solid var(--border-color)',
                        borderRadius: '0.5rem',
                        padding: '1rem',
                        display: 'grid',
                        gap: '0.5rem'
                    }}>
                        {classes.length === 0 ? (
                            <p>Анги олдсонгүй</p>
                        ) : (
                            classes.map(cls => (
                                <label key={cls.class_id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', padding: '0.25rem' }}>
                                    <input
                                        type="checkbox"
                                        checked={selectedClasses.includes(cls.class_id)}
                                        onChange={() => toggleClassSelection(cls.class_id)}
                                        style={{ width: '1.1rem', height: '1.1rem', cursor: 'pointer' }}
                                    />
                                    <span>
                                        <strong>{cls.class_name}</strong>
                                        {cls.profession && <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginLeft: '0.5rem' }}>({cls.profession})</span>}
                                    </span>
                                </label>
                            ))
                        )}
                    </div>

                    <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: '1rem' }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setAssignModalOpen(false)}>
                            Болих
                        </button>
                        <button type="submit" className="btn btn-primary">
                            Хадгалах
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
