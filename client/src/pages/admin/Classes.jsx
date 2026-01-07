import { useState, useEffect } from 'react';
import { usersAPI, classesAPI } from '../../api';
import Modal from '../../components/Modal';
import { useToast } from '../../context/ToastContext';

export default function AdminClasses() {
    const [classes, setClasses] = useState([]);
    const [teachers, setTeachers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingClass, setEditingClass] = useState(null);
    const [formData, setFormData] = useState({ class_name: '', profession: '', grade: '', teacher_id: '' });
    const { addToast } = useToast();

    const [selectedProfession, setSelectedProfession] = useState('all');

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [classesRes, teachersRes] = await Promise.all([
                classesAPI.getAll(),
                usersAPI.getByRole('teacher'),
            ]);
            setClasses(classesRes.data);
            setTeachers(teachersRes.data);
        } catch (error) {
            console.error('Failed to fetch data:', error);
            addToast('Өгөгдөл татахад алдаа гарлаа', 'error');
        } finally {
            setLoading(false);
        }
    };

    const openModal = (cls = null) => {
        if (cls) {
            setEditingClass(cls);
            setFormData({
                class_name: cls.class_name,
                profession: cls.profession || '',
                grade: cls.grade || '',
                teacher_id: cls.teacher_id || ''
            });
        } else {
            setEditingClass(null);
            setFormData({ class_name: '', profession: '', grade: '1', teacher_id: '' });
        }
        setModalOpen(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.teacher_id) {
            addToast('Багшаа сонгоно уу', 'warning');
            return;
        }

        try {
            if (editingClass) {
                await classesAPI.update(editingClass.class_id, formData);
                addToast('Ангийн мэдээлэл шинэчлэгдлээ', 'success');
            } else {
                await classesAPI.create(formData);
                addToast('Анги амжилттай нэмэгдлээ', 'success');
            }
            setModalOpen(false);
            fetchData();
        } catch (error) {
            console.error('Failed to save class:', error);
            addToast(error.response?.data?.error || 'Алдаа гарлаа', 'error');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Устгахдаа итгэлтэй байна уу?')) return;
        try {
            await classesAPI.delete(id);
            addToast('Анги устгагдлаа', 'success');
            fetchData();
        } catch (error) {
            addToast(error.response?.data?.error || 'Алдаа гарлаа', 'error');
        }
    };

    // Extract unique professions
    const professions = [...new Set(classes.map(c => c.profession).filter(Boolean))];

    // Group classes by profession and grade
    const getFilteredClasses = () => {
        let filtered = classes;
        if (selectedProfession !== 'all') {
            filtered = classes.filter(c => c.profession === selectedProfession);
        }

        // Group by grade
        const grouped = {};
        filtered.forEach(cls => {
            const grade = cls.grade || 'Бусад';
            if (!grouped[grade]) grouped[grade] = [];
            grouped[grade].push(cls);
        });

        return grouped;
    };

    if (loading) {
        return <div className="empty-state"><div className="empty-state-icon">⏳</div>Уншиж байна...</div>;
    }

    const groupedClasses = getFilteredClasses();
    const sortedGrades = Object.keys(groupedClasses).sort((a, b) => a - b);

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Мэргэжил ба Ангиуд</h1>
                <p className="page-subtitle">Мэргэжил болон курсээр нь ангилах</p>
            </div>

            <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
                {/* Left Sidebar: Professions */}
                <div style={{ flex: '1 1 250px', maxWidth: '300px' }}>
                    <div className="card" style={{ padding: '0.5rem', position: 'sticky', top: '20px' }}>
                        <h3 style={{ padding: '1rem', borderBottom: '1px solid var(--border-color)', margin: 0 }}>
                            Мэргэжлүүд
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <button
                                className={`btn ${selectedProfession === 'all' ? 'btn-primary' : 'btn-text'}`}
                                style={{ justifyContent: 'flex-start', textAlign: 'left', borderRadius: 0 }}
                                onClick={() => setSelectedProfession('all')}
                            >
                                🏢 Бүх ангиуд ({classes.length})
                            </button>
                            {professions.map(prof => (
                                <button
                                    key={prof}
                                    className={`btn ${selectedProfession === prof ? 'btn-primary' : 'btn-text'}`}
                                    style={{ justifyContent: 'flex-start', textAlign: 'left', borderRadius: 0 }}
                                    onClick={() => setSelectedProfession(prof)}
                                >
                                    🎓 {prof}
                                </button>
                            ))}
                        </div>
                        <div style={{ padding: '1rem', borderTop: '1px solid var(--border-color)' }}>
                            <button className="btn btn-secondary" style={{ width: '100%' }} onClick={() => openModal()}>
                                ➕ Шинэ анги нэмэх
                            </button>
                        </div>
                    </div>
                </div>

                {/* Right Content: Classes by Grade */}
                <div style={{ flex: '1 1 500px' }}>
                    {sortedGrades.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">🏫</div>
                            <p>Анги байхгүй байна</p>
                        </div>
                    ) : (
                        sortedGrades.map(grade => (
                            <div key={grade} style={{ marginBottom: '2rem' }}>
                                <h3 style={{
                                    borderBottom: '2px solid var(--primary)',
                                    paddingBottom: '0.5rem',
                                    marginBottom: '1rem',
                                    color: 'var(--text-primary)'
                                }}>
                                    {grade === 'Бусад' ? 'Курс тодорхойгүй' : `${grade}-р курс`}
                                </h3>

                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
                                    {groupedClasses[grade].map(cls => (
                                        <div key={cls.class_id} className="card">
                                            <div className="card-header">
                                                <h4 className="card-title">{cls.class_name}</h4>
                                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                    <button className="btn btn-secondary btn-sm" onClick={() => openModal(cls)}>✏️</button>
                                                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(cls.class_id)}>🗑️</button>
                                                </div>
                                            </div>
                                            <div className="card-body">
                                                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                                    {cls.profession || 'Мэргэжилгүй'}
                                                </p>
                                                <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                    <span style={{ fontSize: '1.2rem' }}>👨‍🏫</span>
                                                    <span>{cls.teacher_name || 'Багшгүй'}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingClass ? 'Анги засах' : 'Шинэ анги нэмэх'}
            >
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Мэргэжил</label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Жишээ: Програм хангамж, Хууль"
                            value={formData.profession}
                            onChange={(e) => setFormData({ ...formData, profession: e.target.value })}
                            list="professions-list"
                        />
                        <datalist id="professions-list">
                            {professions.map(p => <option key={p} value={p} />)}
                        </datalist>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <div className="form-group" style={{ flex: 1 }}>
                            <label className="form-label">Курс</label>
                            <select
                                className="form-input form-select"
                                value={formData.grade}
                                onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                            >
                                <option value="1">1-р курс</option>
                                <option value="2">2-р курс</option>
                                <option value="3">3-р курс</option>
                                <option value="4">4-р курс</option>
                                <option value="5">5-р курс</option>
                                <option value="6">6-р курс</option>
                            </select>
                        </div>

                        <div className="form-group" style={{ flex: 2 }}>
                            <label className="form-label">Ангийн нэр / Бүлэг</label>
                            <input
                                type="text"
                                className="form-input"
                                placeholder="Жишээ: ПХ-1А, 2Б"
                                value={formData.class_name}
                                onChange={(e) => setFormData({ ...formData, class_name: e.target.value })}
                                required
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Удирдах багш</label>
                        <select
                            className="form-input form-select"
                            value={formData.teacher_id}
                            onChange={(e) => setFormData({ ...formData, teacher_id: e.target.value })}
                        >
                            <option value="">Багш сонгох...</option>
                            {teachers.map((teacher) => (
                                <option key={teacher.user_id} value={teacher.user_id}>
                                    {teacher.full_name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: '1rem' }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                            Болих
                        </button>
                        <button type="submit" className="btn btn-primary">
                            {editingClass ? 'Хадгалах' : 'Нэмэх'}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
