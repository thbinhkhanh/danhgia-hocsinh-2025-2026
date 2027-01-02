
import { collection, getDocs } from "firebase/firestore";

export const createFetchStudents = ({
  selectedClass,
  selectedSubject,
  setLoadingMessage,
  selectedSemester,
  config,
  studentData,
  setStudents,
  namHocKey,
  db,
  hocKyMap,
  quyDoiTrangThai,
  danhGiaHocSinh,
  setStudentData,
}) => {
  const fetchStudents = async ({ forceReload = false } = {}) => {
    if (!selectedClass || !selectedSubject) return;

    try {
      setLoadingMessage(
        forceReload
          ? "Đang làm mới dữ liệu..."
          : "Đang tải dữ liệu học sinh..."
      );

      const mapTerm = {
        "Giữa kỳ I": "GKI",
        "Cuối kỳ I": "CKI",
        "Giữa kỳ II": "GKII",
        "Cuối năm": "CN",
      };

      const semester = selectedSemester || config?.hocKy;
      if (!semester || !mapTerm[semester]) return;

      const termDoc = mapTerm[semester];
      const classKey = selectedClass.replace(/\./g, "_");

      const subjectKey =
        selectedSubject === "Công nghệ" ? "CongNghe" : "TinHoc";

      const cacheKey = `${classKey}_${selectedSubject}_${termDoc}`;

      // =====================================================
      // 1. ƯU TIÊN DỮ LIỆU ĐÃ CÓ TRONG CONTEXT
      // =====================================================
      const cachedStudents = studentData?.[cacheKey];

      if (
        !forceReload &&
        Array.isArray(cachedStudents) &&
        cachedStudents.length > 0
      ) {
        setStudents(cachedStudents);

        setLoadingMessage("Đã sử dụng dữ liệu từ Context");

        setTimeout(() => setLoadingMessage(""), 1000);
        return cachedStudents;
      }

      // =====================================================
      // 2. CONTEXT KHÔNG CÓ DỮ LIỆU → ĐỌC FIRESTORE
      // =====================================================
      setLoadingMessage("Đang tải dữ liệu từ Firestore...");

      const hsSnap = await getDocs(
        collection(db, `DATA_${namHocKey}`, classKey, "HOCSINH")
      );

      if (hsSnap.empty) {
        setStudents([]);
        setStudentData((prev) => ({
          ...prev,
          [cacheKey]: [],
        }));
        return [];
      }

      const { from: weekFrom, to: weekTo } =
        hocKyMap[semester] || { from: 1, to: 35 };

      const studentList = [];

      hsSnap.forEach((docSnap) => {
        const data = docSnap.data();
        const monData = data?.[subjectKey] || {};

        const hoVaTen = monData.hoVaTen || data.hoVaTen || "";

        const statusByWeek = {};

        const dgtxWeek = monData.dgtx || {};
        const phtWeek = monData.pht || {};
        const ktbcWeek = monData.ktbc || {};
        const gameWeek = monData.game || {};
        const dauTruongWeek = monData.dauTruong || {};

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

          if (weekNum < weekFrom || weekNum > weekTo) return;

          const value = dgtxWeek[key] || {};

          const phtDiem = phtWeek?.[key]?.diem;
          const ktbcDiem = ktbcWeek?.[key]?.TN_diem;

          const gameStatus = gameWeek?.[key]?.GAME_status;
          const dtStatus = dauTruongWeek?.[key]?.DT_status;

          statusByWeek[key] = {
            hs: value?.status || "",
            gv: value?.TN_status || "",
            TN_diem: value?.TN_diem ?? null,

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

        const termData = monData?.ktdk?.[termDoc] || {};

        studentList.push({
          maDinhDanh: docSnap.id,
          hoVaTen,
          ghiChu: data.ghiChu || "",
          statusByWeek,
          dgtx_gv: termData.dgtx_gv || "",
          dgtx_mucdat: termData.dgtx_mucdat || "",
        });
      });

      // =====================================================
      // 3. TÍNH MỨC ĐẠT
      // =====================================================
      const sortedWeekIds = Array.from(
        new Set(
          studentList.flatMap((s) => Object.keys(s.statusByWeek))
        )
      ).sort(
        (a, b) =>
          Number(a.replace(/\D/g, "")) -
          Number(b.replace(/\D/g, ""))
      );

      const evaluatedList = studentList.map((s) => {
        const { xepLoai } = danhGiaHocSinh(
          s,
          weekFrom,
          weekTo
        );

        const weekCols = sortedWeekIds.reduce((acc, weekId) => {
          const weekNum = Number(weekId.replace(/\D/g, ""));
          const raw = s.statusByWeek[weekId] || {};

          acc[`Tuan_${weekNum}_HS`] = raw.hs || "";
          acc[`Tuan_${weekNum}_GV`] = raw.gv || "";
          acc[`Tuan_${weekNum}_TN`] = raw.TN_diem ?? "";
          acc[`Tuan_${weekNum}_PHT`] = raw.PHT_diem ?? "";
          acc[`Tuan_${weekNum}_KTBC`] = raw.KTBC_diem ?? "";
          acc[`Tuan_${weekNum}_GAME`] = raw.GAME_diem ?? "";
          acc[`Tuan_${weekNum}_DT`] = raw.DT_diem ?? "";

          return acc;
        }, {});

        const mucDat = s.dgtx_gv?.trim()
          ? s.dgtx_gv.trim()
          : xepLoai || "";

        return {
          ...s,
          ...weekCols,
          dgtx: mucDat,
          xepLoai,
        };
      });

      evaluatedList.sort((a, b) => {
        const lastA = a.hoVaTen.trim().split(" ").slice(-1)[0];
        const lastB = b.hoVaTen.trim().split(" ").slice(-1)[0];

        return lastA.localeCompare(lastB, "vi", {
          sensitivity: "base",
        });
      });

      const finalList = evaluatedList.map((s, i) => ({
        ...s,
        stt: i + 1,
      }));

      // =====================================================
      // 4. CẬP NHẬT CONTEXT VÀ DANH SÁCH HIỂN THỊ
      // =====================================================

      // Lưu cache trong StudentDataContext (localStorage)
      setStudentData((prev) => ({
        ...prev,
        [cacheKey]: finalList,
      }));

      // TongHopDanhGia truyền setStudentsCalculated vào đây.
      // Hàm này sẽ tính mức đạt chung và cập nhật StudentKTDKContext.
      setStudents(finalList);

      setTimeout(() => setLoadingMessage(""), 1200);

      return finalList;
    } catch (err) {
      console.error("Lỗi khi tải dữ liệu:", err);

      setStudents([]);
      setLoadingMessage("Không thể tải dữ liệu");

      return [];
    }
  };

  return fetchStudents;
};
