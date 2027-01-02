import {
  doc,
  getDoc,
  writeBatch,
} from "firebase/firestore";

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
    // 1. Lọc học sinh hợp lệ
    const validStudents = students.filter(
      (student) => student.maDinhDanh
    );

    // 2. Đọc Firestore SONG SONG
    const results = await Promise.all(
      validStudents.map(async (student) => {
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

        return {
          hsRef,
          changed:
            oldDgtxGv !== newDgtxGv ||
            oldMucDat !== newMucDat,
          newDgtxGv,
          newMucDat,
        };
      })
    );

    // 3. Chỉ lấy học sinh có thay đổi
    const changedResults = results.filter(
      (item) => item.changed
    );

    // 4. Ghi Firestore bằng một batch
    if (changedResults.length > 0) {
      const batch = writeBatch(db);

      changedResults.forEach((item) => {
        batch.set(
          item.hsRef,
          {
            [subjectKey]: {
              ktdk: {
                [termDoc]: {
                  dgtx_gv: item.newDgtxGv,
                  dgtx_mucdat: item.newMucDat,
                },
              },
            },
          },
          { merge: true }
        );
      });

      await batch.commit();

      // Xóa cache hiện tại
      const cacheKey = `${classKey}_${selectedSubject}_${termDoc}`;

      setStudentData?.((prev) => {
        const newCache = { ...prev };
        delete newCache[cacheKey];
        return newCache;
      });
    }

    setSnackbar?.({
      open: true,
      message: "Đã lưu dữ liệu thành công!",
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