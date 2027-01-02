
import { collection, getDocs } from "firebase/firestore";

/**
 * Lấy và tính mức ĐGTX cho lớp, môn và học kỳ đang chọn.
 *
 * Kết quả:
 * {
 *   "maHocSinh1": "T",
 *   "maHocSinh2": "H",
 *   "maHocSinh3": "C"
 * }
 *
 * Không ghi dữ liệu lên Firestore.
 */
export const fetchDgtxForKTDK = async ({
  db,
  namHocKey,
  selectedClass,
  selectedSubject,
  selectedSemester,
}) => {
  if (!db || !selectedClass || !selectedSubject || !selectedSemester) {
    return {};
  }

  const hocKyMap = {
    "Giữa kỳ I": { from: 1, to: 9, term: "GKI" },
    "Cuối kỳ I": { from: 10, to: 18, term: "CKI" },
    "Giữa kỳ II": { from: 19, to: 27, term: "GKII" },
    "Cuối năm": { from: 28, to: 35, term: "CN" },
  };

  const semesterInfo = hocKyMap[selectedSemester];

  if (!semesterInfo) return {};

  const { from, to, term } = semesterInfo;

  const classKey = selectedClass.replace(/\./g, "_");

  const subjectKey =
    selectedSubject === "Công nghệ" ? "CongNghe" : "TinHoc";

  const quyDoiTrangThai = (status) => {
    const value = String(status || "").trim();

    if (value === "Hoàn thành tốt" || value === "T") return "T";
    if (value === "Hoàn thành" || value === "H") return "H";
    if (value === "Chưa hoàn thành" || value === "C") return "C";

    return "";
  };

  const diemMap = {
    T: 3,
    H: 2,
    C: 1,
  };

  const tinhDiemTrungBinh = (statusByWeek) => {
    let tong = 0;
    let dem = 0;

    for (let i = from; i <= to; i++) {
      const raw = statusByWeek?.[`tuan_${i}`];

      if (!raw || typeof raw !== "object") continue;

      const danhGia = [
        raw.hs,
        raw.gv,
        raw.KTBC_diem,
        raw.PHT_diem,
        raw.GAME_diem,
        raw.DT_diem,
      ];

      const diemTuan = danhGia
        .map((value) => {
          const short = quyDoiTrangThai(value);
          return short ? diemMap[short] : null;
        })
        .filter((value) => value !== null);

      if (diemTuan.length > 0) {
        tong +=
          diemTuan.reduce((sum, diem) => sum + diem, 0) /
          diemTuan.length;

        dem++;
      }
    }

    return dem > 0 ? tong / dem : null;
  };

  const xepLoai = (diemTB) => {
    if (diemTB === null) return "";

    if (diemTB >= 2.5) return "T";
    if (diemTB >= 1.5) return "H";

    return "C";
  };

  try {
    const hsSnap = await getDocs(
      collection(
        db,
        `DATA_${namHocKey}`,
        classKey,
        "HOCSINH"
      )
    );

    const dgtxMap = {};

    hsSnap.forEach((docSnap) => {
      const data = docSnap.data();

      const monData = data?.[subjectKey] || {};

      const dgtxWeek = monData.dgtx || {};
      const phtWeek = monData.pht || {};
      const ktbcWeek = monData.ktbc || {};
      const gameWeek = monData.game || {};
      const dauTruongWeek = monData.dauTruong || {};

      const statusByWeek = {};

      const allWeekKeys = new Set([
        ...Object.keys(dgtxWeek),
        ...Object.keys(phtWeek),
        ...Object.keys(ktbcWeek),
        ...Object.keys(gameWeek),
        ...Object.keys(dauTruongWeek),
      ]);

      allWeekKeys.forEach((key) => {
        if (!key.startsWith("tuan_")) return;

        const weekNum = Number(key.replace(/\D/g, ""));

        if (weekNum < from || weekNum > to) return;

        const value = dgtxWeek[key] || {};

        const phtDiem = phtWeek?.[key]?.diem;
        const ktbcDiem = ktbcWeek?.[key]?.TN_diem;

        const gameStatus = gameWeek?.[key]?.GAME_status;
        const dtStatus = dauTruongWeek?.[key]?.DT_status;

        statusByWeek[key] = {
          hs: value?.status || "",
          gv: value?.TN_status || "",

          PHT_diem:
            phtDiem === null ||
            phtDiem === undefined ||
            phtDiem === ""
              ? ""
              : Number(phtDiem) < 50
              ? "C"
              : Number(phtDiem) >= 80
              ? "T"
              : "H",

          KTBC_diem:
            ktbcDiem === null ||
            ktbcDiem === undefined ||
            ktbcDiem === ""
              ? ""
              : Number(ktbcDiem) < 50
              ? "C"
              : Number(ktbcDiem) >= 80
              ? "T"
              : "H",

          GAME_diem: quyDoiTrangThai(gameStatus),
          DT_diem: quyDoiTrangThai(dtStatus),
        };
      });

      const diemTB = tinhDiemTrungBinh(statusByWeek);

      const mucDatTuDong = xepLoai(diemTB);

      // Ưu tiên mức đạt giáo viên đã nhập cho học kỳ này.
      const termData = monData?.ktdk?.[term] || {};

      const mucDatGiaoVien =
        typeof termData.dgtx_gv === "string"
          ? termData.dgtx_gv.trim()
          : "";

      dgtxMap[docSnap.id] =
        mucDatGiaoVien || mucDatTuDong;
    });

    return dgtxMap;
  } catch (error) {
    console.error("Lỗi lấy dữ liệu ĐGTX cho KTDK:", error);
    throw error;
  }
};
