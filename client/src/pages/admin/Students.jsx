import { useState, useEffect } from 'react';
import { usersAPI, classesAPI } from '../../api';
import Modal from '../../components/Modal';
import { useToast } from '../../context/ToastContext';

export default function AdminStudents() {
    const [students, setStudents] = useState([]);
    const [classes, setClasses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingStudent, setEditingStudent] = useState(null);
    const [formData, setFormData] = useState({ full_name: '', email: '', password: '', class_id: '' });
    const [showPassword, setShowPassword] = useState(false);
    const { addToast } = useToast();

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [studentsRes, classesRes] = await Promise.all([
                usersAPI.getByRole('student'),
                classesAPI.getAll(),
            ]);
            setStudents(studentsRes.data);
            setClasses(classesRes.data);
        } catch (error) {
            console.error('Failed to fetch data:', error);
            addToast('Өгөгдөл татахад алдаа гарлаа', 'error');
        } finally {
            setLoading(false);
        }
    };

    const openModal = (student = null) => {
        if (student) {
            setEditingStudent(student);
            setFormData({
                full_name: student.full_name,
                email: student.email,
                password: '',
                class_id: student.class_id || ''
            });
        } else {
            setEditingStudent(null);
            setFormData({ full_name: '', email: '', password: '', class_id: '' });
        }
        setModalOpen(true);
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
        } else if (!editingStudent) {
            addToast('Нууц үг оруулна уу', 'warning');
            return;
        }

        try {
            if (editingStudent) {
                const updateData = { ...formData, role: 'student' };
                if (!updateData.password) delete updateData.password;
                await usersAPI.update(editingStudent.user_id, updateData);
                addToast('Оюутны мэдээлэл шинэчлэгдлээ', 'success');
            } else {
                await usersAPI.create({ ...formData, role: 'student' });
                addToast('Оюутан амжилттай нэмэгдлээ', 'success');
            }
            setModalOpen(false);
            fetchData();
        } catch (error) {
            console.error('Failed to save student:', error);
            addToast(error.response?.data?.error || 'Алдаа гарлаа', 'error');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Устгахдаа итгэлтэй байна уу?')) return;
        try {
            await usersAPI.delete(id);
            addToast('Оюутан устгагдлаа', 'success');
            fetchData();
        } catch (error) {
            console.error('Failed to delete student:', error);
            addToast(error.response?.data?.error || 'Алдаа гарлаа', 'error');
        }
    };

    if (loading) {
        return <div className="empty-state"><div className="empty-state-icon">⏳</div>Уншиж байна...</div>;
    }

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Оюутнууд</h1>
                <p className="page-subtitle">Оюутнуудыг удирдах</p>
            </div>

            <div className="table-container">
                <div className="table-header">
                    <h3 className="table-title">Бүх оюутнууд ({students.length})</h3>
                    <button className="btn btn-primary" onClick={() => openModal()}>
                        ➕ Оюутан нэмэх
                    </button>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Нэр</th>
                            <th>Имэйл</th>
                            <th>Анги</th>
                            <th>Бүртгүүлсэн</th>
                            <th>Үйлдэл</th>
                        </tr>
                    </thead>
                    <tbody>
                        {students.length === 0 ? (
                            <tr>
                                <td colSpan="6" style={{ textAlign: 'center', padding: '2rem' }}>
                                    Оюутан байхгүй байна
                                </td>
                            </tr>
                        ) : (
                            students.map((student) => (
                                <tr key={student.user_id}>
                                    <td>{student.user_id}</td>
                                    <td><strong>{student.full_name}</strong></td>
                                    <td>{student.email}</td>
                                    <td>
                                        {student.class_name ? (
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
                                        ) : <span style={{ color: 'var(--text-muted)' }}>-</span>}
                                    </td>
                                    <td>{new Date(student.created_at).toLocaleDateString('mn-MN')}</td>
                                    <td>
                                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                                            <button className="btn btn-secondary btn-sm" onClick={() => openModal(student)}>
                                                ✏️
                                            </button>
                                            <button className="btn btn-danger btn-sm" onClick={() => handleDelete(student.user_id)}>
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

            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingStudent ? 'Оюутан засах' : 'Шинэ оюутан нэмэх'}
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
                        <label className="form-label">Анги</label>
                        <select
                            className="form-input form-select"
                            value={formData.class_id}
                            onChange={(e) => setFormData({ ...formData, class_id: e.target.value })}
                        >
                            <option value="">Анги сонгох...</option>
                            {classes.map((cls) => (
                                <option key={cls.class_id} value={cls.class_id}>
                                    {cls.class_name} {cls.profession ? `(${cls.profession})` : ''}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label className="form-label">
                            Нууц үг {editingStudent && '(хоосон орхивол өөрчлөхгүй)'}
                        </label>
                        <div style={{ position: 'relative' }}>
                            <input
                                type={showPassword ? "text" : "password"}
                                className="form-input"
                                placeholder="••••••••"
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                {...(!editingStudent && { required: true })}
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
                            {editingStudent ? 'Хадгалах' : 'Нэмэх'}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
