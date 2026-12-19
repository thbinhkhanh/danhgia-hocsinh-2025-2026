import { doc, getDoc } from "firebase/firestore";

export const createHandleRecentStudentClick = ({
  config,
  setOpenSystemLocked,
  selectedClass,
  openExamGame,
  db,
  namHocKey,
  getMode,
  selectedWeek,
  setDoneMessage,
  setOpenDoneDialog,
  setDoneStudent,
  navigate,
  setExpandedStudent,
  saveRecentStudent,
}) => {
  const handleRecentStudentClick = async (student) => {
    if (config?.khoaHeThong) {
      setOpenSystemLocked(true);
      return;
    }

    if (!selectedClass || !student.maDinhDanh) return;

    // Ưu tiên chuyển sang trang TracNghiem_Game.
    if (openExamGame(student)) return;

    const subjectKey =
      config?.mon === "Công nghệ" ? "CongNghe" : "TinHoc";

    const classKey = selectedClass.replace(/\./g, "_");

    try {
      const hsRef = doc(
        db,
        `DATA_${namHocKey}`,
        classKey,
        "HOCSINH",
        student.maDinhDanh
      );

      const hsSnap = await getDoc(hsRef);

      const data = hsSnap.exists() ? hsSnap.data() : {};

      const dgtxData = data?.[subjectKey]?.dgtx || {};
      const ktdkData = data?.[subjectKey]?.ktdk || {};

      const mode = getMode(config || {});

      // ================= BÀI TẬP TUẦN =================
      if (mode === "baitaptuan") {
        if (!selectedWeek) {
          setDoneMessage("⚠️ Chưa chọn tuần.");
          setOpenDoneDialog(true);
          return;
        }

        const currentWeekData =
          dgtxData[`tuan_${selectedWeek}`] || {};

        if (currentWeekData.TN_diem != null) {
          setDoneStudent({
            hoVaTen: student.hoVaTen,
            diemTN: currentWeekData.TN_diem,
            status: currentWeekData.status || "",
          });

          setOpenDoneDialog(true);
          return;
        }

        navigate("/tracnghiem", {
          state: {
            studentId: student.maDinhDanh,
            fullname: student.hoVaTen,
            lop: selectedClass,
            selectedWeek,
            mon: config?.mon || "Tin học",
          },
        });

        return;
      }

      // ================= KIỂM TRA ĐỊNH KỲ =================
      if (mode === "ktdk") {
        const hocKyMap = {
          "Giữa kỳ I": "GKI",
          "Cuối kỳ I": "CKI",
          "Giữa kỳ II": "GKII",
          "Cuối năm": "CN",
        };

        const hocKyCode = hocKyMap[config?.hocKy];

        if (!hocKyCode) {
          setDoneMessage("⚠️ Cấu hình học kỳ không hợp lệ.");
          setOpenDoneDialog(true);
          return;
        }

        const hocKyData = ktdkData?.[hocKyCode] || {};
        const lyThuyet = hocKyData?.lyThuyet ?? null;

        if (lyThuyet != null) {
          setDoneStudent({
            hoVaTen: hocKyData?.hoVaTen ?? student.hoVaTen,
            diemTN: lyThuyet,
            nhanXet: hocKyData?.nhanXet || "",
          });

          setOpenDoneDialog(true);
          return;
        }

        navigate("/tracnghiem", {
          state: {
            studentId: student.maDinhDanh,
            fullname: student.hoVaTen,
            lop: selectedClass,
            selectedWeek,
            mon: config?.mon || "Tin học",
          },
        });

        return;
      }

      // ================= ÔN TẬP =================
      // ================= ÔN TẬP =================
      if (mode === "ontap") {
        navigate("/tracnghiem", {
          state: {
            studentId: student.maDinhDanh,
            fullname: student.hoVaTen,
            lop: selectedClass,
            selectedWeek,
            mon: config?.mon || "Tin học",
            hocKy: config?.hocKy,
            namHoc: config?.namHoc,
            autoStart: true,
          },
        });

        return;
      }

      // ================= ĐÁNH GIÁ TUẦN =================
      if (mode === "danhgiatuan") {
        const currentWeekData =
          dgtxData[`tuan_${selectedWeek}`] || {};

        setExpandedStudent({
          ...student,
          status: currentWeekData.status || "",
        });

        return;
      }

      // ================= FALLBACK =================
      navigate("/tracnghiem", {
        state: {
          studentId: student.maDinhDanh,
          fullname: student.hoVaTen,
          lop: selectedClass,
          selectedWeek,
          mon: config?.mon || "Tin học",
        },
      });
    } catch (err) {
      console.error("❌ Lỗi khi click học sinh:", err);

      setDoneMessage("⚠️ Có lỗi khi kiểm tra trạng thái bài.");
      setOpenDoneDialog(true);
    }

    saveRecentStudent(student);
  };

  return handleRecentStudentClick;
};