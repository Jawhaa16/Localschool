import { useState, useEffect } from 'react';
import { classesAPI, usersAPI, attendanceAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';

export default function TeacherAttendance() {
    const { user } = useAuth();
    const [classes, setClasses] = useState([]);
    const [selectedClass, setSelectedClass] = useState('');
    const [students, setStudents] = useState([]);
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [attendance, setAttendance] = useState({}); // { studentId: status }
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchClasses();
    }, []);

    useEffect(() => {
        if (selectedClass) {
            fetchAttendance();
        }
    }, [selectedClass, date]);

    const fetchClasses = async () => {
        try {
            const res = await classesAPI.getByTeacher(user.user_id);
            setClasses(res.data);
            if (res.data.length > 0) {
                // Ensure we set the ID, converting to string if needed for select value consistency
                setSelectedClass(res.data[0].class_id);
            }
        } catch (error) { console.error(error); }
    };

    const fetchAttendance = async () => {
        setLoading(true);
        try {
            const [studentsRes, attendanceRes] = await Promise.all([
                usersAPI.getStudentsByClass(selectedClass),
                attendanceAPI.getByClassDate(selectedClass, date)
            ]);
            setStudents(studentsRes.data);

            // Map existing attendance
            const attMap = {};

            if (attendanceRes.data.length > 0) {
                // Pre-fill existing records
                attendanceRes.data.forEach(r => attMap[r.student_id] = r.status);
                // Fill missing with 'present' if needed, or leave blank/default
                studentsRes.data.forEach(s => {
                    if (!attMap[s.user_id]) attMap[s.user_id] = 'present';
                });
            } else {
                // Init everyone as 'present' for new day
                studentsRes.data.forEach(s => attMap[s.user_id] = 'present');
            }

            setAttendance(attMap);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleStatusChange = (studentId, status) => {
        setAttendance(prev => ({ ...prev, [studentId]: status }));
    };

    const handleSave = async () => {
        try {
            const records = Object.entries(attendance).map(([sid, status]) => ({
                student_id: sid,
                status
            }));
            await attendanceAPI.save({ class_id: selectedClass, date, records });
            alert('Ирц бүртгэгдлээ');
        } catch (error) {
            alert('Алдаа гарлаа');
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'present': return '#10b981'; // Green
            case 'absent': return '#ef4444'; // Red
            case 'late': return '#f59e0b'; // Amber
            case 'excused': return '#3b82f6'; // Blue
            default: return 'gray';
        }
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Ирц бүртгэл</h1>
                <p className="page-subtitle">Сурагчдын ирцийг бүртгэх</p>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <select className="form-input" style={{ width: 'auto', minWidth: '200px' }}
                    value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
                    {classes.map(c => <option key={c.class_id} value={c.class_id}>{c.class_name}</option>)}
                </select>
                <input type="date" className="form-input" style={{ width: 'auto' }}
                    value={date} onChange={e => setDate(e.target.value)} />
                <button className="btn btn-primary" onClick={handleSave}>Хадгалах</button>
            </div>

            {loading ? <div className="empty-state"><div className="empty-state-icon">⏳</div>Уншиж байна...</div> : (
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Сурагч</th>
                                <th>Статус</th>
                            </tr>
                        </thead>
                        <tbody>
                            {students.map(student => (
                                <tr key={student.user_id}>
                                    <td><strong>{student.full_name}</strong></td>
                                    <td>
                                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                            {['present', 'absent', 'late', 'excused'].map(status => (
                                                <button
                                                    key={status}
                                                    onClick={() => handleStatusChange(student.user_id, status)}
                                                    style={{
                                                        padding: '0.4rem 0.8rem',
                                                        borderRadius: '6px',
                                                        border: `1px solid ${attendance[student.user_id] === status ? getStatusColor(status) : 'var(--border-color)'}`,
                                                        backgroundColor: attendance[student.user_id] === status ? getStatusColor(status) : 'transparent',
                                                        color: attendance[student.user_id] === status ? 'white' : 'var(--text-primary)',
                                                        cursor: 'pointer',
                                                        fontWeight: attendance[student.user_id] === status ? '600' : '400',
                                                        transition: 'all 0.2s'
                                                    }}
                                                >
                                                    {{
                                                        'present': 'Ирсэн',
                                                        'absent': 'Тасалсан',
                                                        'late': 'Хоцорсон',
                                                        'excused': 'Чөлөөтэй'
                                                    }[status]}
                                                </button>
                                            ))}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {students.length === 0 && <tr><td colSpan="2" style={{ textAlign: 'center', padding: '2rem' }}>Сурагч олдсонгүй</td></tr>}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
