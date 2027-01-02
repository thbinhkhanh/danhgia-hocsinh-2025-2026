
import { doc, getDoc, writeBatch } from "firebase/firestore";
import { db } from "../firebase";

export const handleSaveAll = async ({
  students,
  selectedClass,
  selectedSubject,
  config,
  namHocKey,
  setStudentData,
  setSnackbar,
}) => {
  if (!students?.length || !selectedClass || !selectedSubject) return;

  const selectedSemester = config?.hocKy || "Giữa kỳ I";

  const mapTerm = {
    "Giữa kỳ I": "GKI",
    "Cuối kỳ I": "CKI",
    "Giữa kỳ II": "GKII",
    "Cuối năm": "CN",
  };

  const termDoc = mapTerm[selectedSemester];
  if (!termDoc) return;

  const classKey = String(selectedClass).replace(/\./g, "_");
  const namHoc = String(namHocKey).replace(/-/g, "_");

  const subjectKey =
    selectedSubject === "Công nghệ" ? "CongNghe" : "TinHoc";

  try {
    const batch = writeBatch(db);
    let changedCount = 0;

    // Đọc và so sánh từng học sinh trước khi ghi
    for (const student of students) {
      if (!student.maDinhDanh) continue;

      const hsRef = doc(
        db,
        `DATA_${namHoc}`,
        classKey,
        "HOCSINH",
        student.maDinhDanh
      );

      const hsSnap = await getDoc(hsRef);

      const currentData = hsSnap.exists()
        ? hsSnap.data()?.[subjectKey]?.ktdk?.[termDoc] || {}
        : {};

      const newDgtxGv = student.dgtx_gv ?? "";
      const newMucDat = student.dgtx ?? "";

      const oldDgtxGv = currentData.dgtx_gv ?? "";
      const oldMucDat = currentData.dgtx_mucdat ?? "";

      // Không có thay đổi thì bỏ qua, không ghi Firestore
      if (
        oldDgtxGv === newDgtxGv &&
        oldMucDat === newMucDat
      ) {
        continue;
      }

      batch.set(
        hsRef,
        {
          [subjectKey]: {
            ktdk: {
              [termDoc]: {
                dgtx_gv: newDgtxGv,
                dgtx_mucdat: newMucDat,
              },
            },
          },
        },
        { merge: true }
      );

      changedCount++;
    }

    // Chỉ commit khi thực sự có học sinh thay đổi
    if (changedCount > 0) {
      await batch.commit();

      // Xóa cache đúng lớp, môn và học kỳ hiện tại
      const cacheKey = `${classKey}_${selectedSubject}_${termDoc}`;

      if (setStudentData) {
        setStudentData((prev) => {
          const newCache = { ...prev };
          delete newCache[cacheKey];
          return newCache;
        });
      }
    }

    setSnackbar?.({
      open: true,
      message:
        changedCount > 0
          ? `Đã cập nhật ${changedCount} học sinh có thay đổi!`
          : "Dữ liệu đã giống Firestore, không cần ghi lại!",
      severity: "success",
    });
  } catch (error) {
    console.error("Lỗi lưu xếp loại:", error);

    setSnackbar?.({
      open: true,
      message: `Lỗi lưu dữ liệu: ${error.message}`,
      severity: "error",
    });
  }
};
