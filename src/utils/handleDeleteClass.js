export const createHandleDeleteClass = ({
  selectedClassesToDelete,
  classes,
  selectedClass,
  updateClasses,
  setSelectedClass,
  setSelectedClassesToDelete,
  setDeleteClassDialogOpen,
}) => {
  const handleDeleteClass = async () => {
    if (
      selectedClassesToDelete.length ===
      0
    ) {
      alert(
        "⚠️ Vui lòng chọn ít nhất một lớp để xóa."
      );
      return;
    }

    // =====================================================
    // LẤY DANH SÁCH HIỆN TẠI
    // TỪ SelectedClassContext
    // =====================================================
    const currentClasses =
      Array.isArray(classes)
        ? classes
        : [];

    // =====================================================
    // TẠO DANH SÁCH SAU KHI XÓA
    // =====================================================
    const updated =
      currentClasses
        .filter(
          (cls) =>
            !selectedClassesToDelete.includes(
              cls
            )
        )
        .sort();

    // =====================================================
    // XÁC ĐỊNH LỚP TIẾP THEO
    // =====================================================
    let nextClass =
      selectedClass;

    if (
      selectedClassesToDelete.includes(
        selectedClass
      )
    ) {
      nextClass =
        updated[0] || "";
    }

    try {
      // ===================================================
      // CẬP NHẬT:
      // 1. SelectedClassContext
      // 2. localStorage
      // 3. Firestore DANHSACH_LOP
      // ===================================================
      await updateClasses(
        updated
      );

      // ===================================================
      // CẬP NHẬT LỚP ĐANG CHỌN
      // Context + localStorage + CONFIG
      // ===================================================
      await setSelectedClass(
        nextClass
      );

      // ===================================================
      // ĐÓNG GIAO DIỆN
      // ===================================================
      setSelectedClassesToDelete(
        []
      );

      setDeleteClassDialogOpen(
        false
      );
    } catch (err) {
      console.error(
        "❌ Lỗi khi xóa lớp:",
        err
      );

      alert(
        "Không thể xóa lớp."
      );
    }
  };

  return handleDeleteClass;
};