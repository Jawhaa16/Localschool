import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { classesAPI, materialsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/Modal';
import { useToast } from '../../context/ToastContext';

export default function TeacherMaterials() {
    const { user } = useAuth();
    const [searchParams] = useSearchParams();
    const classIdParam = searchParams.get('class');
    const { addToast } = useToast();

    const [classes, setClasses] = useState([]);
    const [selectedClass, setSelectedClass] = useState(classIdParam || '');
    const [materials, setMaterials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);

    // formData for upload
    const [title, setTitle] = useState('');
    const [linkUrl, setLinkUrl] = useState('');
    const [selectedFile, setSelectedFile] = useState(null);

    useEffect(() => {
        fetchClasses();
    }, []);

    useEffect(() => {
        if (selectedClass) {
            fetchMaterials();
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

    const fetchMaterials = async () => {
        try {
            const res = await materialsAPI.getByClass(selectedClass);
            setMaterials(res.data);
        } catch (error) {
            console.error('Failed to fetch materials:', error);
            addToast('Материал татахад алдаа гарлаа', 'error');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const data = new FormData();
            data.append('class_id', selectedClass);
            data.append('title', title);

            if (selectedFile) {
                data.append('file', selectedFile);
            } else if (linkUrl) {
                data.append('content_url', linkUrl);
            }

            await materialsAPI.create(data);

            setModalOpen(false);
            setTitle('');
            setLinkUrl('');
            setSelectedFile(null);
            fetchMaterials();
            addToast('Материал амжилттай нэмэгдлээ', 'success');
        } catch (error) {
            console.error('Failed to create material:', error);
            addToast(error.response?.data?.error || 'Алдаа гарлаа', 'error');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Устгахдаа итгэлтэй байна уу?')) return;
        try {
            await materialsAPI.delete(id);
            fetchMaterials();
            addToast('Материал устгагдлаа', 'success');
        } catch (error) {
            addToast(error.response?.data?.error || 'Алдаа гарлаа', 'error');
        }
    };

    // Helper to get full URL or relative path
    const getFileUrl = (url) => {
        if (!url) return '#';
        if (url.startsWith('http')) return url;
        return `http://localhost:5000/${url}`; // Assuming server runs on 5000
    };

    // Determine icon
    const getIcon = (url) => {
        if (!url) return '📄';
        if (url.startsWith('http') && !url.includes('localhost')) return '🔗';
        const ext = url.split('.').pop().toLowerCase();
        if (['pdf'].includes(ext)) return '📕';
        if (['doc', 'docx'].includes(ext)) return '📘';
        if (['ppt', 'pptx'].includes(ext)) return '📙';
        if (['xls', 'xlsx'].includes(ext)) return '📗';
        if (['jpg', 'jpeg', 'png', 'gif'].includes(ext)) return '🖼️';
        if (['mp4', 'mov', 'avi'].includes(ext)) return '🎥';
        if (['zip', 'rar'].includes(ext)) return '📦';
        return '📄';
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

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Хичээлийн материал</h1>
                <p className="page-subtitle">Хичээлийн материал оруулах, удирдах</p>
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
                    ➕ Материал нэмэх
                </button>
            </div>

            {materials.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">📄</div>
                    <p>Энэ ангид материал байхгүй байна</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
                    {materials.map((material) => (
                        <div key={material.material_id} className="card">
                            <div className="card-header" style={{ alignItems: 'flex-start', paddingBottom: '0.5rem' }}>
                                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                                    <div style={{ fontSize: '1.5rem' }}>{getIcon(material.content_url)}</div>
                                    <h3 className="card-title" style={{ fontSize: '1rem' }}>{material.title}</h3>
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(material.material_id)} style={{ padding: '0.25rem 0.5rem' }}>
                                        🗑️
                                    </button>
                                </div>
                            </div>
                            <div className="card-body">
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                                    {new Date(material.created_at).toLocaleDateString('mn-MN')}
                                </p>
                                {material.content_url && (
                                    <a
                                        href={getFileUrl(material.content_url)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn btn-secondary btn-sm"
                                        style={{ width: '100%', justifyContent: 'center' }}
                                    >
                                        {material.content_url.startsWith('uploads/') ? '📄 Файл нээх' : '🔗 Линк нээх'}
                                    </a>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Материал нэмэх">
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Гарчиг</label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Хичээлийн нэр"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Линк (URL) {selectedFile && <span style={{ fontSize: '0.8rem', color: 'orange' }}>(Файл сонгосон тул линк ашиглахгүй)</span>}</label>
                        <input
                            type="url"
                            className="form-input"
                            placeholder="https://..."
                            value={linkUrl}
                            onChange={(e) => setLinkUrl(e.target.value)}
                            disabled={!!selectedFile}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Эсвэл Файл хуулах</label>
                        <input
                            type="file"
                            className="form-input"
                            onChange={(e) => setSelectedFile(e.target.files[0])}
                            accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.mp4"
                        />
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                            PDF, Word, Excel, Зураг, Видео (Ихдээ 50MB)
                        </p>
                    </div>

                    <div className="modal-footer" style={{ padding: 0, border: 'none', marginTop: '1rem' }}>
                        <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                            Болих
                        </button>
                        <button type="submit" className="btn btn-primary">
                            Нэмэх
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
