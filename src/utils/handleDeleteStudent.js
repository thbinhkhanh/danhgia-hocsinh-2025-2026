import { deleteDoc, doc } from "firebase/firestore";

export const createHandleDeleteStudent = ({
  selectedClass,
  setIsAdding,
  setEditingStudent,
  students,
  setStudents,
  setStudentData,
  db,
  namHocKey,
  setHoveredHS,
}) => {
  const handleDeleteStudent = async (
    student
  ) => {
    if (!student) return;

    const ma =
      student.maDinhDanh;

    const classKey =
      selectedClass.replace(
        ".",
        "_"
      );

    setIsAdding(false);
    setEditingStudent(null);

    const oldStudents =
      students;

    // =====================================================
    // OPTIMISTIC UI
    // =====================================================
    const updatedStudents =
      students
        .filter(
          (s) =>
            s.maDinhDanh !== ma
        )
        .map((s, i) => ({
          ...s,
          stt: i + 1,
        }));

    setStudents(
      updatedStudents
    );

    setStudentData(
      (prev) => ({
        ...prev,
        [selectedClass]:
          updatedStudents,
      })
    );

    try {
      // ===================================================
      // FIRESTORE
      // ===================================================
      await deleteDoc(
        doc(
          db,
          `DATA_${namHocKey}`,
          classKey,
          "HOCSINH",
          ma
        )
      );
    } catch (err) {
      console.error(
        "❌ Lỗi khi xóa học sinh:",
        err
      );

      // ===================================================
      // ROLLBACK
      // ===================================================
      setStudents(
        oldStudents
      );

      setStudentData(
        (prev) => ({
          ...prev,
          [selectedClass]:
            oldStudents,
        })
      );
    }

    setHoveredHS(null);
  };

  return handleDeleteStudent;
};