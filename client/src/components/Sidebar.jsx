import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Sidebar() {
    const { user, logout } = useAuth();
    const location = useLocation();

    const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

    const getNavItems = () => {
        switch (user?.role) {
            case 'admin':
                return [
                    {
                        section: 'Удирдлага', items: [
                            { path: '/admin', icon: '📊', label: 'Дашбоард' },
                            { path: '/admin/classes', icon: '🏫', label: 'Ангиуд' },
                            { path: '/admin/teachers', icon: '👨‍🏫', label: 'Багш нар' },
                            { path: '/admin/students', icon: '👨‍🎓', label: 'Оюутнууд' },
                        ]
                    }
                ];
            case 'teacher':
                return [
                    {
                        section: 'Миний хэсэг', items: [
                            { path: '/teacher', icon: '📊', label: 'Дашбоард' },
                            { path: '/teacher/classes', icon: '🏫', label: 'Миний ангиуд' },
                            { path: '/teacher/students', icon: '👨‍🎓', label: 'Миний сурагчид' },
                            { path: '/teacher/attendance', icon: '📅', label: 'Ирц бүртгэл' },
                            { path: '/teacher/materials', icon: '📚', label: 'Хичээлүүд' },
                            { path: '/teacher/assignments', icon: '📝', label: 'Даалгавар' },
                        ]
                    }
                ];
            case 'student':
                return [
                    {
                        section: 'Миний хэсэг', items: [
                            { path: '/student', icon: '📊', label: 'Дашбоард' },
                            { path: '/student/materials', icon: '📚', label: 'Хичээлүүд' },
                            { path: '/student/assignments', icon: '📝', label: 'Даалгавар' },
                            { path: '/student/grades', icon: '📈', label: 'Үнэлгээ' },
                        ]
                    }
                ];
            default:
                return [];
        }
    };

    const getRoleLabel = (role) => {
        switch (role) {
            case 'admin': return 'Админ';
            case 'teacher': return 'Багш';
            case 'student': return 'Оюутан';
            default: return role;
        }
    };

    const getInitials = (name) => {
        if (!name) return '?';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    return (
        <aside className="sidebar">
            <div className="sidebar-header">
                <div className="sidebar-logo">
                    <div className="sidebar-logo-icon">🎓</div>
                    <span>LocalSchool</span>
                </div>
            </div>

            <nav className="sidebar-nav">
                {getNavItems().map((section, idx) => (
                    <div key={idx} className="nav-section">
                        <div className="nav-section-title">{section.section}</div>
                        {section.items.map((item) => (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`nav-link ${isActive(item.path) ? 'active' : ''}`}
                            >
                                <span className="nav-link-icon">{item.icon}</span>
                                <span>{item.label}</span>
                            </Link>
                        ))}
                    </div>
                ))}
            </nav>

            <div className="sidebar-footer">
                <div className="user-info">
                    <div className="user-avatar">{getInitials(user?.full_name)}</div>
                    <div className="user-details">
                        <div className="user-name">{user?.full_name}</div>
                        <div className="user-role">{getRoleLabel(user?.role)}</div>
                    </div>
                </div>
                <button onClick={logout} className="logout-btn">
                    <span>🚪</span>
                    <span>Гарах</span>
                </button>
            </div>
        </aside>
    );
}
