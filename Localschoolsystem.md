1. Хэрэглэгчийн эрхийн шинэ бүтэц
Админ - Дээд эрх

Багш бүртгэх/устгах/засварлах
Анги үүсгэх/удирдах (7А, 8Б гэх мэт)
Оюутан бүртгэх, ангид хуваарилах
Систем тохируулах
Бүх статистик харах

Багш - Зөвхөө өөрийн хариуцсан ангиудтай ажиллана

ЗӨВХӨН өөрийн хариуцсан ангид хичээл оруулах
Тухайн ангийн оюутны жагсаалт харах
Даалгавар үүсгэх, өгсөн даалгаврыг харах
Үнэлгээ оруулах (зөвхөн өөрийн ангийнхны)

Оюутан - Хязгаарлагдмал эрх

ЗӨВХӨН өөрийн ангийн хичээлүүдийг харах
Даалгавраа өгөх (зөвхөн багш харна)
Үнэлгээ харах

2. Өгөгдлийн санд ямар хүснэгтүүд хэрэгтэй
sql-- Хэрэглэгчид
users
- id
- username
- email
- password_hash
- role (admin/teacher/student)
- full_name
- created_at

-- Анги (7А, 8Б гэх мэт)
classes
- id
- name (жишээ: "7А", "10Б")
- grade_level (7, 8, 9...)
- academic_year (2025-2026)
- created_at

-- Багш ямар ангид хичээл заадаг вэ
teacher_classes (багш-анги харилцаа)
- id
- teacher_id (багшийн ID)
- class_id (ангийн ID)
- subject (хичээлийн нэр: Математик, Физик гэх мэт)
- assigned_date

-- Оюутан ямар ангид байдаг вэ
student_classes
- id
- student_id
- class_id
- enrolled_date

-- Хичээлийн материал (багш оруулсан)
course_materials
- id
- teacher_class_id (teacher_classes-аас)
- title
- description
- type (video/pdf/document/link)
- file_url
- uploaded_date

-- Даалгавар
assignments
- id
- teacher_class_id (ямар анги, ямар багшийн даалгавар)
- title
- description
- due_date
- max_score
- created_at

-- Оюутны өгсөн даалгавар (зөвхөн багш харна)
submissions
- id
- assignment_id
- student_id
- file_url (оюутны хийсэн ажил)
- submitted_date
- score (оноо - багш оруулна)
- feedback (багшийн тайлбар)
- status (submitted/graded/late)

-- Мэдэгдэл
notifications
- id
- user_id
- message
- type (new_assignment/grade_posted/announcement)
- is_read
- created_at
3. Чухал логикууд
Нууцлал ба эрхийн хязгаарлалт:
Багш:
javascript// Багш зөвхөн өөрийн хариуцсан ангийн хичээл оруулна
if (teacher.classes.includes(classId)) {
  // Хичээл оруулж болно
} else {
  // Эрхгүй!
}
Оюутан:
javascript// Оюутан зөвхөн өөрийн ангийн хичээл харна
const materials = await Materials.find({
  teacher_class_id: { 
    $in: student.class.teacher_classes 
  }
});
Даалгаврын нууцлал:
javascript// Зөвхөн багш өгсөн даалгаврыг харна
// Бусад оюутнууд харахгүй
if (user.role === 'teacher' && assignment.teacher_id === user.id) {
  // Бүх submission-ийг харуулна
} else if (user.role === 'student') {
  // Зөвхөн өөрийнхөө submission харуулна
}
```

## 4. Экран, функцийн жишээ

### Админ дашбоард:
- Анги удирдах (7А, 7Б, 8А нэмэх)
- "7А ангид Математик багш Дорж-ийг хуваарилах"
- Оюутан нэмээд "Болд 7А ангид байна" гэж тохируулах

### Багшийн дашбоард:
```
Миний хариуцсан ангиуд:
- 7А Математик (25 оюутан)
- 8Б Математик (28 оюутан)

7А ангид хичээл оруулах:
[Хичээлийн гарчиг оруулах]
[PDF файл оруулах]
[Хадгалах]

7А ангид даалгавар өгөх:
[Даалгаврын нэр]
[Дуусах хугацаа]
[Файл хавсаргах]

Өгсөн даалгаврууд харах:
Болд - [файл татах] - үнэлгээ өгөх
Дорж - [файл татах] - үнэлгээ өгөх
```

### Оюутны дашбоард:
```
Миний анги: 7А

Миний хичээлүүд (зөвхөн 7А-ын хичээл):
- Математик (Багш: Дорж)
  - Хичээл 1: Алгебрийн үндэс [PDF татах]
  - Хичээл 2: Тэгшитгэл [Видео үзэх]
  
Даалгавар:
- Бодлого бод (дуусах: 2026-01-10)
  [Файл оруулах] [Илгээх]
  Статус: Хүлээгдэж байна

Үнэлгээ:
- Өмнөх даалгавар: 85/100
  Багшийн санал: "Сайн ажилласан!"
5. Хөгжүүлэх дараалал
1-р алхам: Админ систем

Админ нэвтрэх
Анги үүсгэх (7А, 8Б...)
Багш бүртгэх
Багш + Анги + Хичээл холбох

2-р алхам: Оюутан бүртгэх

Оюутан үүсгэх
Ангид хуваарилах

3-р алхам: Багш хэсэг

Багш нэвтэрч, өөрийн ангиудыг харах
Хичээлийн материал оруулах
Даалгавар үүсгэх

4-р алхам: Оюутан хэсэг

Оюутан өөрийн ангийн хичээл харах
Даалгавар өгөх (файл upload)

5-р алхам: Үнэлгээний систем

Багш submission харж үнэлгээ өгөх
Оюутан үнэлгээгээ харах

6-р алхам: Нэмэлт

Мэдэгдэл
Статистик
Хайлт

6. Технологи
Backend:
javascript// Express route жишээ
// Багш зөвхөн өөрийн ангийн даалгавар харна
router.get('/submissions/:assignmentId', authMiddleware, async (req, res) => {
  const assignment = await Assignment.findById(req.params.assignmentId);
  
  // Багш эсэхийг шалгах
  if (req.user.role !== 'teacher') {
    return res.status(403).json({ error: 'Эрхгүй' });
  }
  
  // Энэ багшийн даалгавар мөн эсэхийг шалгах
  const teacherClass = await TeacherClass.findOne({
    teacher_id: req.user.id,
    id: assignment.teacher_class_id
  });
  
  if (!teacherClass) {
    return res.status(403).json({ error: 'Таны ангийн даалгавар биш' });
  }
  
  // Бүх submission буцаана
  const submissions = await Submission.find({ 
    assignment_id: req.params.assignmentId 
  });
  
  res.json(submissions);
});