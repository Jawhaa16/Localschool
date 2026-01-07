import { useState, useEffect } from 'react';
import { classesAPI, materialsAPI } from '../../api';
import { useToast } from '../../context/ToastContext';

export default function StudentMaterials() {
    const [classes, setClasses] = useState([]);
    const [selectedClass, setSelectedClass] = useState('');
    const [materials, setMaterials] = useState([]);
    const [loading, setLoading] = useState(true);
    const { addToast } = useToast();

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

    const fetchMaterials = async () => {
        try {
            const res = await materialsAPI.getByClass(selectedClass);
            setMaterials(res.data);
        } catch (error) {
            console.error('Failed to fetch materials:', error);
            addToast('Материал татахад алдаа гарлаа', 'error');
        }
    };

    // Helper to determine icon based on file extension or type
    const getIcon = (url) => {
        if (!url) return '📄';
        if (url.startsWith('http') && !url.includes('localhost')) return '🔗'; // External link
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

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Хичээлийн материал</h1>
                <p className="page-subtitle">Багш нарын оруулсан хичээлүүд</p>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
                <select
                    className="form-input form-select"
                    style={{ maxWidth: '300px' }}
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                >
                    {classes.map((cls) => (
                        <option key={cls.class_id} value={cls.class_id}>
                            {cls.class_name} - {cls.teacher_name || 'Багш тодорхойгүй'}
                        </option>
                    ))}
                </select>
            </div>

            {materials.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">📚</div>
                    <p>Энэ ангид материал оруулсангүй</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
                    {materials.map((material) => (
                        <div key={material.material_id} className="card hover-card">
                            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: '1rem' }}>
                                    <div style={{ fontSize: '2.5rem', lineHeight: 1 }}>
                                        {getIcon(material.content_url)}
                                    </div>
                                    <div>
                                        <h3 className="card-title" style={{ fontSize: '1.1rem', marginBottom: '0.25rem' }}>{material.title}</h3>
                                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                            {new Date(material.created_at).toLocaleDateString('mn-MN')}
                                        </p>
                                    </div>
                                </div>
                                <div style={{ marginTop: 'auto' }}>
                                    {material.content_url && (
                                        <a
                                            href={material.content_url.startsWith('http') ? material.content_url : `http://localhost:5000/${material.content_url}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="btn btn-primary btn-sm"
                                            style={{ width: '100%', justifyContent: 'center' }}
                                        >
                                            {material.content_url.startsWith('uploads/') ? '📥 Татах / Үзэх' : '🔗 Линкээр орох'}
                                        </a>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
