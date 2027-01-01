import { doc, writeBatch } from "firebase/firestore";
import { db } from "../firebase";
import { tinhVaLuuDiemDGTX } from "./tinhVaLuuDiemDGTX";

export const handleSaveAll = async ({
  students,
  config,
  selectedClass,
  selectedSubject,
  namHocKey,
  setStudentData,
  setSnackbar,
}) => {
  if (!students || students.length === 0) return;

  const selectedSemester =
    config?.hocKy || "Giữa kỳ I";

  const selectedMon =
    selectedSubject || config?.mon || "Công nghệ";

  const isCongNghe = selectedMon === "Công nghệ";

  const mapTerm = {
    "Giữa kỳ I": "GKI",
    "Cuối kỳ I": "CKI",
    "Giữa kỳ II": "GKII",
    "Cuối năm": "CN",
  };

  const termDoc = mapTerm[selectedSemester] || "CN";

  const isGiuaKy = selectedSemester
    .toLowerCase()
    .includes("giữa");

  const weekRangeMap = {
    "Giữa kỳ I": { from: 1, to: 9 },
    "Giữa kỳ II": { from: 19, to: 27 },
  };

  const weekRange =
    weekRangeMap[selectedSemester] || {
      from: 1,
      to: 9,
    };

  const classKey = String(selectedClass || "")
    .replace(/\./g, "_");

  const namHoc = String(namHocKey || "")
    .replace(/-/g, "_");

  const batch = writeBatch(db);

  students.forEach((s) => {
    if (!s.maDinhDanh) return;

    const hsRef = doc(
      db,
      `DATA_${namHoc}`,
      classKey,
      "HOCSINH",
      s.maDinhDanh
    );

    const termUpdate = {};

    if (s.dgtx_gv !== undefined) {
      termUpdate.dgtx_gv = s.dgtx_gv;
    }

    if (s.dgtx !== undefined) {
      termUpdate.dgtx_mucdat = s.dgtx;
    }

    if (Object.keys(termUpdate).length === 0) return;

    batch.set(
      hsRef,
      {
        [isCongNghe ? "CongNghe" : "TinHoc"]: {
          ktdk: {
            [termDoc]: termUpdate,
          },
        },
      },
      { merge: true }
    );
  });

  try {
    await batch.commit();

    if (isGiuaKy) {
      await tinhVaLuuDiemDGTX({
        namHocKey,
        selectedClass,
        selectedSubject: selectedMon,
        selectedSemester,
        weekFrom: weekRange.from,
        weekTo: weekRange.to,
      });
    }

    // Xóa cache sau khi ghi thành công
    const cacheKey =
      `${classKey}_${selectedMon}_${termDoc}`;

    if (setStudentData) {
      setStudentData((prev) => {
        const newCache = { ...prev };
        delete newCache[cacheKey];
        return newCache;
      });
    }

    setSnackbar?.({
      open: true,
      message: "✅ Lưu dữ liệu thành công!",
      severity: "success",
    });
  } catch (err) {
    console.error(
      "❌ Lỗi ghi dữ liệu lên Firestore:",
      err
    );

    setSnackbar?.({
      open: true,
      message: `❌ Lỗi lưu dữ liệu: ${err.message}`,
      severity: "error",
    });
  }
};