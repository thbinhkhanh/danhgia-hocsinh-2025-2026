import {
  deleteDoc,
  doc,
  getDoc,
  setDoc,
  updateDoc,
} from "firebase/firestore";

export const createHandleSaveStudent = ({
  editingStudent,
  newName,
  newMaDinhDanh,
  newGhiChu,
  selectedClass,
  students,
  setStudents,
  setStudentData,
  setIsAdding,
  setEditingStudent,
  db,
  namHocKey,
}) => {
  const handleSaveStudent = async () => {
    if (
      !editingStudent ||
      !newName.trim() ||
      !newMaDinhDanh.trim()
    ) {
      return;
    }

    const maCu =
      editingStudent.maDinhDanh;

    const maMoi =
      newMaDinhDanh.trim();

    const ten =
      newName.trim();

    const classKey =
      selectedClass.replace(
        ".",
        "_"
      );

    // Snapshot rollback
    const oldStudents =
      students;

    // =====================================================
    // OPTIMISTIC UI
    // =====================================================
    const updatedList =
      students.map((s) =>
        s.maDinhDanh === maCu
          ? {
              ...s,
              maDinhDanh: maMoi,
              hoVaTen: ten,
              ghiChu: newGhiChu.trim(),
            }
          : s
      );

    setStudents(
      updatedList
    );

    setStudentData(
      (prev) => ({
        ...prev,
        [selectedClass]:
          updatedList,
      })
    );

    setIsAdding(false);
    setEditingStudent(null);

    try {
      // ===================================================
      // KHÔNG ĐỔI MÃ
      // ===================================================
      if (maCu === maMoi) {
        await updateDoc(
          doc(
            db,
            `DATA_${namHocKey}`,
            classKey,
            "HOCSINH",
            maCu
          ),
          {
            hoVaTen: ten,
            ghiChu: newGhiChu.trim(),
          }
        );

        return;
      }

      // ===================================================
      // ĐỔI MÃ ĐỊNH DANH
      // ===================================================
      const oldRef = doc(
        db,
        `DATA_${namHocKey}`,
        classKey,
        "HOCSINH",
        maCu
      );

      const newRef = doc(
        db,
        `DATA_${namHocKey}`,
        classKey,
        "HOCSINH",
        maMoi
      );

      // ===================================================
      // KIỂM TRA MÃ MỚI
      // ===================================================
      const newSnap =
        await getDoc(newRef);

      if (newSnap.exists()) {
        alert(
          `Mã định danh "${maMoi}" đã tồn tại.`
        );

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

        return;
      }

      // ===================================================
      // LẤY DỮ LIỆU CŨ
      // ===================================================
      const oldSnap =
        await getDoc(oldRef);

      if (!oldSnap.exists()) {
        throw new Error(
          "Không tìm thấy học sinh với mã định danh cũ."
        );
      }

      const oldData =
        oldSnap.data();

      // ===================================================
      // TẠO DOCUMENT MỚI
      // ===================================================
      await setDoc(
        newRef,
        {
          ...oldData,
          maDinhDanh: maMoi,
          hoVaTen: ten,
          ghiChu: newGhiChu.trim(),
        }
      );

      // ===================================================
      // XÓA DOCUMENT CŨ
      // ===================================================
      await deleteDoc(oldRef);
    } catch (err) {
      console.error(
        "❌ Lỗi update Firestore:",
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

      alert(
        "Không thể lưu thông tin học sinh."
      );
    }
  };

  return handleSaveStudent;
};