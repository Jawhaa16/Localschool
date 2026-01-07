import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// Auth
export const authAPI = {
    login: (email, password) => axios.post(`${API_URL}/auth/login`, { email, password }),
    register: (data) => axios.post(`${API_URL}/auth/register`, data),
    me: () => axios.get(`${API_URL}/auth/me`),
};

// Users
export const usersAPI = {
    getAll: () => axios.get(`${API_URL}/users`),
    getTeacherStudents: () => axios.get(`${API_URL}/users/teacher-students`),
    getStudentsByClass: (classId) => axios.get(`${API_URL}/users/class/${classId}`),
    getByRole: (role) => axios.get(`${API_URL}/users/role/${role}`),
    create: (data) => axios.post(`${API_URL}/users`, data),
    update: (id, data) => axios.put(`${API_URL}/users/${id}`, data),
    delete: (id) => axios.delete(`${API_URL}/users/${id}`),
    assignClasses: (teacherId, classIds) => axios.post(`${API_URL}/users/${teacherId}/classes`, { class_ids: classIds }),
    getAssignedClasses: (teacherId) => axios.get(`${API_URL}/users/${teacherId}/classes`),
};

// Classes
export const classesAPI = {
    getAll: () => axios.get(`${API_URL}/classes`),
    getByTeacher: (teacherId) => axios.get(`${API_URL}/classes/teacher/${teacherId}`),
    getOne: (id) => axios.get(`${API_URL}/classes/${id}`),
    create: (data) => axios.post(`${API_URL}/classes`, data),
    update: (id, data) => axios.put(`${API_URL}/classes/${id}`, data),
    delete: (id) => axios.delete(`${API_URL}/classes/${id}`),
};

// Materials
export const materialsAPI = {
    getByClass: (classId) => axios.get(`${API_URL}/materials/class/${classId}`),
    getOne: (id) => axios.get(`${API_URL}/materials/${id}`),
    create: (data) => axios.post(`${API_URL}/materials`, data),
    update: (id, data) => axios.put(`${API_URL}/materials/${id}`, data),
    delete: (id) => axios.delete(`${API_URL}/materials/${id}`),
};

// Assignments
export const assignmentsAPI = {
    getByClass: (classId) => axios.get(`${API_URL}/assignments/class/${classId}`),
    getOne: (id) => axios.get(`${API_URL}/assignments/${id}`),
    create: (data) => axios.post(`${API_URL}/assignments`, data),
    update: (id, data) => axios.put(`${API_URL}/assignments/${id}`, data),
    delete: (id) => axios.delete(`${API_URL}/assignments/${id}`),
};

// Submissions
export const submissionsAPI = {
    getByAssignment: (assignmentId) => axios.get(`${API_URL}/submissions/assignment/${assignmentId}`),
    getMy: () => axios.get(`${API_URL}/submissions/my`),
    submit: (data) => axios.post(`${API_URL}/submissions`, data),
    grade: (id, grade) => axios.put(`${API_URL}/submissions/${id}/grade`, { grade }),
};

// Announcements
export const announcementsAPI = {
    getAll: () => axios.get(`${API_URL}/announcements`),
    create: (data) => axios.post(`${API_URL}/announcements`, data),
    delete: (id) => axios.delete(`${API_URL}/announcements/${id}`),
};

// Attendance
export const attendanceAPI = {
    getByClassDate: (classId, date) => axios.get(`${API_URL}/attendance/${classId}/${date}`),
    save: (data) => axios.post(`${API_URL}/attendance`, data),
};
