import { doc, getDoc, setDoc } from "firebase/firestore";

export const createHandleAddStudent = ({
  isAdding,
  newMaDinhDanh,
  newName,
  newGhiChu,
  selectedClass,
  db,
  namHocKey,
  students,
  setStudents,
  setStudentData,
  setIsAdding,
  setEditingStudent,
  setNewMaDinhDanh,
  setNewName,
  setNewGhiChu,
}) => {
  const handleAddStudent = async () => {
    // =====================================================
    // CHỐNG GỌI HÀM NGOÀI LUỒNG THÊM
    // =====================================================
    if (!isAdding) {
      console.warn(
        "⚠️ handleAddStudent bị gọi khi không ở chế độ Thêm. Đã chặn."
      );
      return;
    }

    // =====================================================
    // KIỂM TRA DỮ LIỆU
    // =====================================================
    const ma = newMaDinhDanh?.trim();
    const ten = newName?.trim().toUpperCase();

    if (!ma || !ten || !selectedClass) {
      return;
    }

    // =====================================================
    // CLASS KEY
    // =====================================================
    const classKey = String(selectedClass).replace(/\./g, "_");
    const lop = selectedClass;

    // =====================================================
    // KHÔNG TỰ GHI ĐÈ HỌC SINH ĐÃ CÓ TRONG LỚP
    // =====================================================
    const studentRef = doc(
      db,
      `DATA_${namHocKey}`,
      classKey,
      "HOCSINH",
      ma
    );

    try {
      const existingSnap = await getDoc(studentRef);

      if (existingSnap.exists()) {
        console.warn(
          `⚠️ Mã ${ma} đã tồn tại trong lớp ${lop}. Không ghi đè dữ liệu.`
        );
        alert(`Mã định danh ${ma} đã tồn tại trong lớp ${lop}.`);
        return;
      }

      // ===================================================
      // STT
      // ===================================================
      const sttMoi = students.length + 1;

      // ===================================================
      // DỮ LIỆU MỚI
      // ===================================================
      const studentDataNew = {
        hoVaTen: ten,
        ghiChu: newGhiChu.trim(),
        lop,
        stt: sttMoi,

        TinHoc: {
          dgtx: {},
          ktdk: {
            CN: {},
            CKI: {},
            GKI: {},
            GKII: {},
          },
          ontap: {
            CN: {},
            CKI: {},
            GKI: {},
            GKII: {},
          },
        },

        CongNghe: {
          dgtx: {},
          ktdk: {
            CN: {},
            CKI: {},
            GKI: {},
            GKII: {},
          },
          ontap: {
            CN: {},
            CKI: {},
            GKI: {},
            GKII: {},
          },
        },
      };

      // ===================================================
      // FIRESTORE
      // Dùng setDoc KHÔNG merge
      // ===================================================
      await setDoc(
        studentRef,
        studentDataNew
      );

      // ===================================================
      // CHỈ CẬP NHẬT UI SAU KHI FIRESTORE THÀNH CÔNG
      // ===================================================
      const newStudent = {
        maDinhDanh: ma,
        hoVaTen: ten,
        ghiChu: newGhiChu.trim(),
        lop,
        stt: sttMoi,
        TinHoc: studentDataNew.TinHoc,
        CongNghe: studentDataNew.CongNghe,
      };

      const updatedStudents = [
        ...students,
        newStudent,
      ];

      setStudents(updatedStudents);

      setStudentData((prev) => ({
        ...prev,
        [selectedClass]: updatedStudents,
      }));

      // ===================================================
      // ĐÓNG TRẠNG THÁI THÊM
      // ===================================================
      setIsAdding(false);
      setEditingStudent(null);
      setNewMaDinhDanh("");
      setNewName("");
      setNewGhiChu("");

    } catch (err) {
      console.error(
        "❌ Lỗi khi thêm học sinh:",
        err
      );
    }
  };

  return handleAddStudent;
};