export const createHandleAddClass = ({
  newClass,
  classes,
  updateClasses,
  setSelectedClass,
  setAddingClass,
  setNewClass,
}) => {
  const handleAddClass = async () => {
    if (!newClass.trim()) return;

    const input =
      newClass
        .toUpperCase()
        .replace(/\s+/g, "");

    let generatedClasses = [];

    const parts =
      input.split(",");

    for (let part of parts) {
      // -----------------------------------------------
      // 3A -> 3K
      // -----------------------------------------------
      const matchLetter =
        part.match(
          /^(\d+)([A-Z])->(\d+)?([A-Z])$/
        );

      if (matchLetter) {
        const grade =
          matchLetter[1];

        const start =
          matchLetter[2].charCodeAt(
            0
          );

        const end =
          matchLetter[4].charCodeAt(
            0
          );

        if (start > end)
          continue;

        for (
          let c = start;
          c <= end;
          c++
        ) {
          generatedClasses.push(
            `${grade}${String.fromCharCode(c)}`
          );
        }

        continue;
      }

      // -----------------------------------------------
      // 4.1 -> 4.6
      // -----------------------------------------------
      const matchNumber =
        part.match(
          /^(\d+)\.(\d+)->(\d+)\.(\d+)$/
        );

      if (matchNumber) {
        const grade =
          matchNumber[1];

        const start =
          Number(matchNumber[2]);

        const end =
          Number(matchNumber[4]);

        if (start > end)
          continue;

        for (
          let i = start;
          i <= end;
          i++
        ) {
          generatedClasses.push(
            `${grade}.${i}`
          );
        }

        continue;
      }

      // -----------------------------------------------
      // 1 lớp đơn
      // -----------------------------------------------
      if (
        /^\d+(\.\d+|[A-Z])$/.test(
          part
        )
      ) {
        generatedClasses.push(
          part
        );
      }
    }

    // =====================================================
    // KIỂM TRA ĐỊNH DẠNG
    // =====================================================
    if (
      generatedClasses.length === 0
    ) {
      alert(
        "❌ Định dạng không hợp lệ!"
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
    // LOẠI LỚP ĐÃ TỒN TẠI
    // =====================================================
    const uniqueNew =
      generatedClasses.filter(
        (cls) =>
          !currentClasses.includes(
            cls
          )
      );

    if (
      uniqueNew.length === 0
    ) {
      alert(
        "⚠️ Các lớp đã tồn tại!"
      );
      return;
    }

    // =====================================================
    // TẠO DANH SÁCH MỚI
    // =====================================================
    const updated = [
      ...currentClasses,
      ...uniqueNew,
    ].sort();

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
      // CHỌN LỚP MỚI
      // Context + localStorage + CONFIG
      // ===================================================
      await setSelectedClass(
        uniqueNew[0]
      );

      setAddingClass(false);
      setNewClass("");
    } catch (err) {
      console.error(
        "❌ Lỗi khi thêm lớp:",
        err
      );

      alert(
        "Không thể thêm lớp."
      );
    }
  };

  return handleAddClass;
};